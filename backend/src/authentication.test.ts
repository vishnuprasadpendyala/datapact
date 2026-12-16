
import { beforeEach, afterEach, describe, expect, test } from 'vitest';
import { Wallet } from 'ethers';
import request from 'supertest';
import { mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { createApp } from './app.js';

describe('PBI-02 authentication and catalogue security', () => {
  const sender = Wallet.createRandom();
  const receiver = Wallet.createRandom();
  const outsider = Wallet.createRandom();

  let dir: string;
  let time: number;
  let instance: ReturnType<typeof createApp>;

  beforeEach(() => {
    time = 1700000000;
    dir = mkdtempSync(join(tmpdir(), 'datapact-auth-'));

    instance = createApp({
      storageDir: dir,
      fixtureDir: resolve('fixtures'),
      now: () => time,
      roles: {
        sender: sender.address,
        receiver: receiver.address,
        chainId: 31337
      }
    });
  });

  afterEach(() => {
    instance?.close();
    rmSync(dir, { recursive: true, force: true });
  });

  async function login(wallet: typeof sender) {
    const challenge = await request(instance.app)
      .post('/api/challenge')
      .send({ wallet: wallet.address })
      .expect(200);

    const signature = await wallet.signMessage(
      challenge.body.message
    );

    return request(instance.app)
      .post('/api/login')
      .send({
        nonce: challenge.body.nonce,
        signature
      })
      .expect(200);
  }

  test('unauthenticated catalogue access is denied', async () => {
    await request(instance.app)
      .get('/api/datasets')
      .expect(401);
  });

  test('sender can authenticate and register datasets', async () => {
    const session = await login(sender);
    expect(session.body.role).toBe('sender');

    for (const id of ['climate', 'energy', 'mobility']) {
      await request(instance.app)
        .post('/api/dataset-registration')
        .set('Authorization', `Bearer ${session.body.token}`)
        .send({ id })
        .expect(200);
    }

    const catalogue = await request(instance.app)
      .get('/api/datasets')
      .set('Authorization', `Bearer ${session.body.token}`)
      .expect(200);

    expect(catalogue.body).toHaveLength(3);
  });

  test('receiver can authenticate but cannot register datasets', async () => {
    const session = await login(receiver);
    expect(session.body.role).toBe('receiver');

    await request(instance.app)
      .get('/api/datasets')
      .set('Authorization', `Bearer ${session.body.token}`)
      .expect(200);

    await request(instance.app)
      .post('/api/dataset-registration')
      .set('Authorization', `Bearer ${session.body.token}`)
      .send({ id: 'climate' })
      .expect(403);
  });

  test('unauthorised wallet is rejected', async () => {
    await request(instance.app)
      .post('/api/challenge')
      .send({ wallet: outsider.address })
      .expect(403);
  });

  test('authentication challenge cannot be replayed', async () => {
    const challenge = await request(instance.app)
      .post('/api/challenge')
      .send({ wallet: receiver.address })
      .expect(200);

    const payload = {
      nonce: challenge.body.nonce,
      signature: await receiver.signMessage(
        challenge.body.message
      )
    };

    await request(instance.app)
      .post('/api/login')
      .send(payload)
      .expect(200);

    await request(instance.app)
      .post('/api/login')
      .send(payload)
      .expect(403);
  });

  test('expired authentication challenge is rejected', async () => {
    const challenge = await request(instance.app)
      .post('/api/challenge')
      .send({ wallet: receiver.address })
      .expect(200);

    time += 121;

    await request(instance.app)
      .post('/api/login')
      .send({
        nonce: challenge.body.nonce,
        signature: await receiver.signMessage(
          challenge.body.message
        )
      })
      .expect(403);
  });

  test('sign-out invalidates the server session', async () => {
    const session = await login(receiver);
    const auth = `Bearer ${session.body.token}`;

    await request(instance.app)
      .post('/api/logout')
      .set('Authorization', auth)
      .expect(204);

    await request(instance.app)
      .get('/api/datasets')
      .set('Authorization', auth)
      .expect(401);
  });
});
