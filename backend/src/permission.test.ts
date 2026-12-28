import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { Wallet } from 'ethers';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import request from 'supertest';
import { createApp } from './app.js';
import { AgreementAbsentError, type AgreementState, type ChainReader } from './blockchain.js';
import { hash } from './core.js';
import { createPermissionService } from './permission.js';
import { openStore, type Store } from './storage.js';

const sender = Wallet.createRandom();
const receiver = Wallet.createRandom();
const roles = {
  sender: sender.address,
  receiver: receiver.address,
  chainId: 31337,
  contract: '0x0000000000000000000000000000000000000001',
};
const id = hash('test agreement');
const purpose = 'Synthetic research';
const initialTime = 1700000000;
const expiry = initialTime + 86400;

// Isolated local database and simulated chain responses. No live RPC or real data.
describe('PBI-04 effective permission', () => {
  let dir: string;
  let store: Store;
  let state: AgreementState;
  let time: number;
  let reads: number;
  let chain: ChainReader;
  let prepare: ReturnType<typeof createPermissionService>;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'datapact-permission-'));
    store = openStore(dir, resolve('fixtures'), 4);
    const dataset = store.register('energy');
    const terms = JSON.stringify({
      id,
      dataset: 'energy',
      version: dataset.version,
      datasetHash: dataset.digest,
      receiver: roles.receiver,
      chainId: roles.chainId,
      contract: roles.contract,
      expiry,
      purpose,
      conditions: 'Read-only research access; no redistribution; future access may be withdrawn.',
    });
    const binding = JSON.stringify({
      id,
      datasetHash: dataset.digest,
      termsHash: hash(terms),
      expiry,
      receiver: roles.receiver,
      chainId: roles.chainId,
      contract: roles.contract,
    });
    store.db
      .prepare('INSERT INTO applications VALUES(?,?,?,?,?,?,?,?,?)')
      .run(id, 'energy', roles.receiver, purpose, 1, 'approved', '{}', terms, binding);
    state = {
      receiver: roles.receiver,
      datasetHash: dataset.digest,
      termsHash: hash(terms),
      expiry: BigInt(expiry),
      accepted: true,
      revoked: false,
      blockTimestamp: BigInt(initialTime),
    };
    time = initialTime;
    reads = 0;
    chain = {
      async readAgreement() {
        reads++;
        return { ...state };
      },
      close() {},
    };
    prepare = createPermissionService(store, roles, chain, () => time, 100);
  });

  afterEach(() => {
    store.close();
    rmSync(dir, { recursive: true, force: true });
  });

  test('allows matching approved and accepted agreement, with one-use verified bytes', async () => {
    const authorise = await prepare(id, receiver.address);
    const result = authorise(() => true, 'energy');
    expect(hash(result.bytes)).toBe(state.datasetHash);
    expect(result.d.id).toBe('energy');
    expect(() => authorise(() => true)).toThrow();
    expect(reads).toBe(1);
  });

  test('denies sender, missing applications, pending, rejected and withdrawn approvals before RPC', async () => {
    await expect(prepare(id, sender.address)).rejects.toThrow();
    await expect(prepare(hash('missing'), receiver.address)).rejects.toThrow();
    for (const status of ['pending', 'rejected', 'withdrawn']) {
      store.db.prepare('UPDATE applications SET status=? WHERE id=?').run(status, id);
      await expect(prepare(id, receiver.address)).rejects.toThrow();
    }
    expect(reads).toBe(0);
  });

  test('denies unaccepted, revoked, mismatched and expired on-chain agreements', async () => {
    const original = { ...state };
    for (const change of [
      { accepted: false },
      { revoked: true },
      { receiver: sender.address },
      { datasetHash: hash('other dataset') },
      { termsHash: hash('other terms') },
      { expiry: BigInt(expiry + 1) },
      { blockTimestamp: BigInt(expiry) },
    ]) {
      state = { ...original, ...change };
      const authorise = await prepare(id, receiver.address);
      expect(() => authorise(() => true)).toThrow();
    }
    state = original;
    time = expiry;
    await expect(prepare(id, receiver.address)).rejects.toThrow();
  });

  test('denies tampered terms or binding before RPC', async () => {
    const original = store.application(id)!;
    store.db.prepare('UPDATE applications SET terms=? WHERE id=?').run(original.terms + ' ', id);
    await expect(prepare(id, receiver.address)).rejects.toThrow();
    store.db
      .prepare('UPDATE applications SET terms=?,binding=? WHERE id=?')
      .run(original.terms, '{}', id);
    await expect(prepare(id, receiver.address)).rejects.toThrow();
    expect(reads).toBe(0);
  });

  test('denies tampered file bytes and a different requested dataset', async () => {
    const first = await prepare(id, receiver.address);
    expect(() => first(() => true, 'mobility')).toThrow();
    const second = await prepare(id, receiver.address);
    writeFileSync(join(dir, 'energy.csv'), 'modified synthetic data');
    expect(() => second(() => true, 'energy')).toThrow();
  });

  test('rechecks withdrawal, session validity and expiry at the point of release', async () => {
    const first = await prepare(id, receiver.address);
    store.db.prepare("UPDATE applications SET status='withdrawn' WHERE id=?").run(id);
    expect(() => first(() => true)).toThrow();
    store.db.prepare("UPDATE applications SET status='approved' WHERE id=?").run(id);
    const second = await prepare(id, receiver.address);
    expect(() => second(() => false)).toThrow();
    const third = await prepare(id, receiver.address);
    time = expiry;
    expect(() => third(() => true)).toThrow();
  });

  test('fails closed on RPC errors and deadline expiry', async () => {
    chain.readAgreement = async () => {
      throw Error('RPC unavailable');
    };
    await expect(prepare(id, receiver.address)).rejects.toThrow();
    chain.readAgreement = async () => new Promise<AgreementState>(() => {});
    await expect(prepare(id, receiver.address)).rejects.toThrow(
      'Blockchain verification unavailable'
    );
  });

  test('permission endpoint requires authentication and exposes only the decision', async () => {
    const instance = createApp({
      storageDir: dir,
      fixtureDir: resolve('fixtures'),
      roles,
      chain,
      now: () => time,
    });
    try {
      const api = request(instance.app);
      const url = `/api/permission/${id}`;
      await api.get(url).expect(401);
      const login = async (wallet: typeof receiver) => {
        const challenge = await api
          .post('/api/challenge')
          .send({ wallet: wallet.address })
          .expect(200);
        const session = await api
          .post('/api/login')
          .send({
            nonce: challenge.body.nonce,
            signature: await wallet.signMessage(challenge.body.message),
          })
          .expect(200);
        return `Bearer ${session.body.token}`;
      };
      const senderAuth = await login(sender);
      const receiverAuth = await login(receiver);
      await api.get(url).set('Authorization', senderAuth).expect(403);
      const allowed = await api.get(url).set('Authorization', receiverAuth).expect(200);
      expect(allowed.body).toEqual({ permitted: true });
      expect(allowed.headers['cache-control']).toBe('no-store');
      chain.readAgreement = async () => {
        throw Error('private RPC details not for response');
      };
      const unavailable = await api.get(url).set('Authorization', receiverAuth).expect(503);
      expect(unavailable.text).not.toContain('private RPC');
      chain.readAgreement = async () => {
        throw new AgreementAbsentError();
      };
      await api.get(url).set('Authorization', receiverAuth).expect(403);
      store.db.prepare("UPDATE applications SET status='withdrawn' WHERE id=?").run(id);
      await api.get(url).set('Authorization', receiverAuth).expect(403);
    } finally {
      instance.close();
    }
  });
});
