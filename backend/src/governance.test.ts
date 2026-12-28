import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { Wallet, ZeroAddress } from 'ethers';
import request from 'supertest';
import { mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { createApp } from './app.js';
import { hash } from './core.js';

describe('PBI-03 access governance', () => {
  const sender = Wallet.createRandom();
  const receiver = Wallet.createRandom();
  // Synthetic configuration only: no contract is deployed or contacted.
  const registry = '0x0000000000000000000000000000000000000001';
  const now = 1700000000;
  const assessment = {
    purpose: 'Synthetic academic energy analysis.',
    minimisation: 'Only the requested dataset.',
    risks: 'Redistribution remains possible.',
    safeguards: 'Proposed time-limited, read-only access.',
    rationale: 'Purpose and duration are proportionate.',
  };
  const application = { dataset: 'energy', purpose: 'Synthetic energy research', duration: 7 };
  let dir: string;
  let instance: ReturnType<typeof createApp>;
  let senderAuth: string;
  let receiverAuth: string;
  let datasetHash: string;

  function start(contract = registry) {
    instance = createApp({
      storageDir: dir,
      fixtureDir: resolve('fixtures'),
      now: () => now,
      roles: { sender: sender.address, receiver: receiver.address, chainId: 31337, contract },
    });
  }

  async function login(wallet: typeof sender) {
    const challenge = await request(instance.app)
      .post('/api/challenge')
      .send({ wallet: wallet.address })
      .expect(200);
    const session = await request(instance.app)
      .post('/api/login')
      .send({
        nonce: challenge.body.nonce,
        signature: await wallet.signMessage(challenge.body.message),
      })
      .expect(200);
    return `Bearer ${session.body.token}`;
  }

  async function authenticate() {
    senderAuth = await login(sender);
    receiverAuth = await login(receiver);
  }

  async function submit() {
    const result = await request(instance.app)
      .post('/api/applications')
      .set('Authorization', receiverAuth)
      .send(application)
      .expect(201);
    return result.body.id as string;
  }

  function review(id: string, decision: string, fields: unknown = assessment, auth = senderAuth) {
    return request(instance.app)
      .post(`/api/applications/${id}/review`)
      .set('Authorization', auth)
      .send({ decision, assessment: fields });
  }

  function detail(id: string, auth = senderAuth) {
    return request(instance.app).get(`/api/applications/${id}`).set('Authorization', auth);
  }

  function history(id: string, auth = senderAuth) {
    return request(instance.app).get(`/api/applications/${id}/reviews`).set('Authorization', auth);
  }

  beforeEach(async () => {
    dir = mkdtempSync(join(tmpdir(), 'datapact-governance-'));
    start();
    await authenticate();
    const registered = await request(instance.app)
      .post('/api/dataset-registration')
      .set('Authorization', senderAuth)
      .send({ id: 'energy' })
      .expect(200);
    datasetHash = registered.body.digest;
  });

  afterEach(() => {
    instance?.close();
    rmSync(dir, { recursive: true, force: true });
  });

  test('valid receiver application persists with pending status', async () => {
    const id = await submit();
    instance.close();
    start();
    await authenticate();
    const result = await detail(id, receiverAuth).expect(200);
    expect(result.body).toMatchObject({
      id,
      ...application,
      receiver: receiver.address,
      status: 'pending',
      terms: null,
      binding: null,
    });
  });

  test('invalid dataset, purpose and duration are rejected', async () => {
    for (const changes of [
      { dataset: 'missing' },
      { dataset: 'climate' },
      { purpose: '   ' },
      { duration: 0 },
      { duration: 31 },
      { duration: 1.5 },
    ]) {
      await request(instance.app)
        .post('/api/applications')
        .set('Authorization', receiverAuth)
        .send({ ...application, ...changes })
        .expect(400);
    }
  });

  test('sender cannot apply and receiver cannot review or retrieve review history', async () => {
    await request(instance.app)
      .post('/api/applications')
      .set('Authorization', senderAuth)
      .send(application)
      .expect(403);
    const id = await submit();
    await review(id, 'approved', assessment, receiverAuth).expect(403);
    await history(id, receiverAuth).expect(403);
    expect((await detail(id).expect(200)).body.status).toBe('pending');
  });

  test('incomplete privacy assessment does not change application state', async () => {
    const id = await submit();
    await review(id, 'rejected', { rationale: 'Incomplete' }).expect(400);
    expect((await detail(id).expect(200)).body.status).toBe('pending');
    expect((await history(id).expect(200)).body).toEqual([]);
  });

  test('rejection is recorded and cannot be converted into approval', async () => {
    const id = await submit();
    await review(id, 'rejected').expect(204);
    await review(id, 'approved').expect(409);
    const result = await detail(id).expect(200);
    expect(result.body).toMatchObject({ status: 'rejected', terms: null, binding: null });
    const reviews = (await history(id).expect(200)).body;
    expect(reviews).toHaveLength(1);
    expect(reviews[0]).toMatchObject({ decision: 'rejected', reviewed_at: now });
    expect(JSON.parse(reviews[0].assessment)).toEqual(assessment);
    expect((await detail(id, receiverAuth).expect(200)).body).not.toHaveProperty('assessment');
    const list = (
      await request(instance.app)
        .get('/api/applications')
        .set('Authorization', receiverAuth)
        .expect(200)
    ).body;
    expect(list).toHaveLength(1);
    expect(list[0]).not.toHaveProperty('assessment');
  });

  test('missing registry configuration refuses approval without recording a review', async () => {
    const id = await submit();
    instance.close();
    start(ZeroAddress);
    await authenticate();
    const result = await review(id, 'approved').expect(409);
    expect(result.body.error).toBe('Configure the intended registry address before approval');
    expect((await detail(id).expect(200)).body).toMatchObject({
      status: 'pending',
      terms: null,
      binding: null,
    });
    expect((await history(id).expect(200)).body).toEqual([]);
  });

  test('approval binds the exact dataset, terms, receiver, expiry and deployment configuration', async () => {
    const id = await submit();
    await review(id, 'approved').expect(204);
    const result = (await detail(id).expect(200)).body;
    expect(result.status).toBe('approved');
    expect(JSON.parse(result.terms)).toMatchObject({
      commitmentVersion: 2,
      salt: expect.stringMatching(/^0x[0-9a-f]{64}$/),
    });
    expect(JSON.parse(result.terms)).toMatchObject({
      id,
      dataset: 'energy',
      version: '1',
      datasetHash,
      receiver: receiver.address,
      chainId: 31337,
      contract: registry,
      expiry: now + 7 * 86400,
      purpose: application.purpose,
    });
    expect(JSON.parse(result.binding)).toEqual({
      id,
      datasetHash,
      termsHash: hash(result.terms),
      expiry: now + 7 * 86400,
      receiver: receiver.address,
      chainId: 31337,
      contract: registry,
    });
  });

  test('withdrawal requires a rationale and preserves original assessment and binding', async () => {
    const id = await submit();
    await review(id, 'approved').expect(204);
    const approved = (await detail(id).expect(200)).body;
    await review(id, 'withdrawn', { rationale: ' ' }).expect(400);
    await review(id, 'withdrawn', { rationale: 'Synthetic project ended.' }).expect(204);
    const withdrawn = (await detail(id).expect(200)).body;
    expect(withdrawn).toMatchObject({
      status: 'withdrawn',
      assessment: approved.assessment,
      terms: approved.terms,
      binding: approved.binding,
    });
    await review(id, 'approved').expect(409);
    const reviews = (await history(id).expect(200)).body;
    expect(reviews.map((r: { decision: string }) => r.decision)).toEqual(['withdrawn', 'approved']);
    expect(JSON.parse(reviews[0].assessment)).toEqual({ rationale: 'Synthetic project ended.' });
    expect(JSON.parse(reviews[1].assessment)).toEqual(assessment);
  });
  test('admin reports require sender authentication and report actual repository totals', async () => {
    for (const route of ['/api/admin/summary', '/api/admin/releases']) {
      await request(instance.app).get(route).expect(401);
      await request(instance.app).get(route).set('Authorization', receiverAuth).expect(403);
      const response = await request(instance.app)
        .get(route)
        .set('Authorization', senderAuth)
        .expect(200);
      expect(response.headers['cache-control']).toBe('no-store');
    }
    await submit();
    const id = await submit();
    await review(id, 'approved').expect(204);
    const report = await request(instance.app)
      .get('/api/admin/summary')
      .set('Authorization', senderAuth)
      .expect(200);
    expect(report.body).toEqual({
      datasets: 1,
      applications: { total: 2, pending: 1, approved: 1, rejected: 0, withdrawn: 0 },
      releases: { total: 0, rows: 0 },
    });
    await request(instance.app)
      .get('/api/admin/releases?offset=-1')
      .set('Authorization', senderAuth)
      .expect(400);
    expect(
      (
        await request(instance.app)
          .get('/api/admin/releases?offset=0')
          .set('Authorization', senderAuth)
          .expect(200)
      ).body
    ).toEqual([]);
  });

  test('new approvals have distinct random salts and evidence excludes confidential review details', async () => {
    const first = await submit();
    const second = await submit();
    await review(first, 'approved').expect(204);
    await review(second, 'approved').expect(204);
    const a = (await detail(first).expect(200)).body;
    const b = (await detail(second).expect(200)).body;
    expect(JSON.parse(a.terms).salt).not.toBe(JSON.parse(b.terms).salt);
    expect(JSON.parse(a.binding)).not.toHaveProperty('salt');
    const path = '/api/applications/' + first + '/evidence';
    await request(instance.app).get(path).expect(401);
    for (const auth of [senderAuth, receiverAuth]) {
      const evidence = await request(instance.app).get(path).set('Authorization', auth).expect(200);
      expect(evidence.body).toEqual({
        status: 'approved',
        decisions: [{ decision: 'approved', reviewed_at: now }],
        releases: [],
        totals: { pages: 0, rows: 0 },
        offset: 0,
      });
      expect(evidence.headers['cache-control']).toBe('no-store');
      await request(instance.app)
        .get(path + '?offset=-1')
        .set('Authorization', auth)
        .expect(400);
    }
  });

  test('agreement list filters before pagination and retains receiver privacy', async () => {
    await submit();
    const id = await submit();
    await review(id, 'approved').expect(204);
    for (const auth of [senderAuth, receiverAuth]) {
      const result = await request(instance.app)
        .get('/api/applications?view=agreements')
        .set('Authorization', auth)
        .expect(200);
      expect(result.body).toHaveLength(1);
      expect(result.body[0]).toMatchObject({ id, status: 'approved' });
      if (auth === receiverAuth) expect(result.body[0]).not.toHaveProperty('assessment');
      expect(
        (
          await request(instance.app)
            .get('/api/applications?view=agreements&offset=1')
            .set('Authorization', auth)
            .expect(200)
        ).body
      ).toEqual([]);
    }
    await request(instance.app)
      .get('/api/applications?view=unknown')
      .set('Authorization', senderAuth)
      .expect(400);
  });

  test('pending review queue filters before pagination and is sender-only', async () => {
    const first = await submit();
    const reviewed = await submit();
    await review(reviewed, 'approved').expect(204);
    const rejected = await submit();
    await review(rejected, 'rejected').expect(204);
    const last = await submit();
    const path = '/api/applications?view=pending';
    await request(instance.app).get(path).expect(401);
    await request(instance.app).get(path).set('Authorization', receiverAuth).expect(403);
    const all = await request(instance.app).get(path).set('Authorization', senderAuth).expect(200);
    expect(all.body.map((a: { id: string }) => a.id)).toEqual([last, first]);
    const next = await request(instance.app)
      .get(path + '&offset=1')
      .set('Authorization', senderAuth)
      .expect(200);
    expect(next.body.map((a: { id: string }) => a.id)).toEqual([first]);
  });
});
