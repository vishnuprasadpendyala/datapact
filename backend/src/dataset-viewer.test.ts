import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { Wallet } from 'ethers';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { createApp } from './app.js';
import { openStore, type Store } from './storage.js';
import { buildAgreementCommitment } from './agreement-commitment.js';
import { hash } from './core.js';
import { countries, publicDatasets, type DatasetId } from './research-datasets.js';
import type { AgreementState } from './blockchain.js';

const sender = Wallet.createRandom();
const receiver = Wallet.createRandom();
const roles = {
  sender: sender.address,
  receiver: receiver.address,
  chainId: 31337,
  contract: '0x0000000000000000000000000000000000000001',
};
const id = hash('viewer test');
const start = 1700000000;
const expiry = start + 300;
const url = `/api/datasets/energy/agreements/${id}/rows`;

describe.each(['synthetic', 'public'] as const)(
  'PBI-05 protected pages (%s schema, simulated chain and fabricated fixtures)',
  (mode) => {
    let dir: string, store: Store, instance: ReturnType<typeof createApp>;
    let state: AgreementState, now: number, reads: number, failRpc: boolean;
    let auth: string, senderAuth: string;
    beforeEach(async () => {
      dir = mkdtempSync(join(tmpdir(), 'datapact-viewer-'));
      const fixtures = join(dir, 'fixtures');
      mkdirSync(fixtures);
      for (const [i, name] of ['energy', 'climate', 'mobility'].entries()) {
        const rows = Array.from({ length: 45 }, (_, j) =>
          mode === 'public'
            ? `${countries[Math.floor(j / 14)]},${2010 + (j % 14)},${i * 20 + j}`
            : `synthetic-${String(j + 1).padStart(2, '0')},${i * 100 + j}`
        );
        const header =
          mode === 'public'
            ? `country_code,year,${publicDatasets[name as DatasetId].column}`
            : 'sample,value';
        writeFileSync(join(fixtures, name + '.csv'), header + '\n' + rows.join('\n') + '\n');
      }
      const storageDir = join(dir, 'private');
      store = openStore(storageDir, fixtures, 5, mode);
      const d = store.register('energy');
      store.register('mobility');
      const purpose = 'Synthetic research';
      const { terms, binding } = buildAgreementCommitment(
        { id, dataset: 'energy', purpose },
        d,
        roles,
        expiry,
        '0x' + 'ab'.repeat(32)
      );
      store.db
        .prepare('INSERT INTO applications VALUES(?,?,?,?,?,?,?,?,?)')
        .run(
          id,
          d.id,
          roles.receiver,
          purpose,
          1,
          'approved',
          '{}',
          terms,
          JSON.stringify(binding)
        );
      state = {
        receiver: roles.receiver,
        datasetHash: d.digest,
        termsHash: binding.termsHash,
        expiry: BigInt(expiry),
        accepted: true,
        revoked: false,
        blockTimestamp: BigInt(start),
      };
      now = start;
      reads = 0;
      failRpc = false;
      instance = createApp({
        storageDir,
        fixtureDir: fixtures,
        datasetMode: mode,
        roles,
        now: () => now,
        chain: {
          async readAgreement() {
            reads++;
            if (failRpc) throw Error('RPC unavailable');
            return { ...state };
          },
          close() {},
        },
      });
      const api = request(instance.app);
      async function login(wallet: typeof receiver) {
        const challenge = await api
          .post('/api/challenge')
          .send({ wallet: wallet.address })
          .expect(200);
        const response = await api
          .post('/api/login')
          .send({
            nonce: challenge.body.nonce,
            signature: await wallet.signMessage(challenge.body.message),
          })
          .expect(200);
        return 'Bearer ' + response.body.token;
      }
      auth = await login(receiver);
      senderAuth = await login(sender);
    });
    afterEach(() => {
      instance?.close();
      store?.close();
      if (dir) rmSync(dir, { recursive: true, force: true });
    });
    const logs = () => store.db.prepare('SELECT * FROM releases ORDER BY offset').all();
    test('bounds each page, repeats RPC and records release metadata only', async () => {
      const api = request(instance.app);
      for (const [offset, count, next] of [
        [0, 20, 20],
        [20, 20, 40],
        [40, 5, null],
      ]) {
        const r = await api
          .get(url + '?offset=' + offset)
          .set('Authorization', auth)
          .expect(200);
        expect(r.headers['cache-control']).toBe('no-store');
        expect(r.body.rows).toHaveLength(count as number);
        expect(r.body.rows[0]).toEqual(
          mode === 'public'
            ? [
                countries[Math.floor(Number(offset) / 14)],
                String(2010 + (Number(offset) % 14)),
                String(offset),
              ]
            : [`synthetic-${String(Number(offset) + 1).padStart(2, '0')}`, String(offset)]
        );
        expect(r.body.columns).toEqual(
          mode === 'public'
            ? ['country_code', 'year', 'electricity_access_percent']
            : ['sample', 'value']
        );
        expect(r.body.nextOffset).toBe(next);
      }
      expect(reads).toBe(3);
      expect(logs()).toHaveLength(3);
      expect(logs()[0]).toMatchObject({
        agreement: id,
        dataset: 'energy',
        version: mode === 'public' ? 'public-1' : '1',
        receiver: roles.receiver,
        offset: 0,
        row_count: 20,
        released_at: start,
      });
    });
    test('admin reports show actual page-release metadata without returning dataset rows', async () => {
      const api = request(instance.app);
      await api.get(url).set('Authorization', auth).expect(200);
      await api
        .get(url + '?offset=20')
        .set('Authorization', auth)
        .expect(200);
      const summary = await api
        .get('/api/admin/summary')
        .set('Authorization', senderAuth)
        .expect(200);
      expect(summary.body.releases).toEqual({ total: 2, rows: 40 });
      const report = await api
        .get('/api/admin/releases?offset=0')
        .set('Authorization', senderAuth)
        .expect(200);
      expect(report.body).toHaveLength(2);
      expect(report.body[0]).toMatchObject({
        agreement: id,
        dataset: 'energy',
        offset: 20,
        row_count: 20,
      });
      expect(Object.keys(report.body[0]).sort()).toEqual([
        'agreement',
        'dataset',
        'id',
        'offset',
        'receiver',
        'released_at',
        'row_count',
        'version',
      ]);
      expect(
        (await api.get('/api/admin/releases?offset=1').set('Authorization', senderAuth).expect(200))
          .body[0].offset
      ).toBe(0);
      await api.get('/api/admin/releases').set('Authorization', auth).expect(403);
      const evidence = await api
        .get('/api/applications/' + id + '/evidence')
        .set('Authorization', auth)
        .expect(200);
      expect(evidence.body.totals).toEqual({ pages: 2, rows: 40 });
      expect(evidence.body.releases[0]).toEqual({
        dataset: 'energy',
        version: mode === 'public' ? 'public-1' : '1',
        offset: 20,
        row_count: 20,
        released_at: start,
      });
      expect(evidence.body.releases[0]).not.toHaveProperty('rows');
    });
    test('direct requests cannot bypass authentication, role or dataset binding', async () => {
      const api = request(instance.app);
      await api.get(url).expect(401);
      await api.get(url).set('Authorization', senderAuth).expect(403);
      for (const path of [
        url.replace('energy', 'mobility'),
        url.replace('energy', 'missing'),
        url.replace(id, hash('missing')),
      ]) {
        await api.get(path).set('Authorization', auth).expect(403);
      }
      await api.get('/api/datasets/energy/download').set('Authorization', auth).expect(404);
      expect(logs()).toHaveLength(0);
    });
    test('rejects invalid pagination and refuses expired, revoked or withdrawn access', async () => {
      const api = request(instance.app);
      for (const query of [
        'offset=-1',
        'offset=1.5',
        'offset=0&offset=1',
        'offset=999999',
        'limit=999',
      ]) {
        await api
          .get(url + '?' + query)
          .set('Authorization', auth)
          .expect(400);
      }
      const first = await api.get(url).set('Authorization', auth).expect(200);
      const retained = JSON.stringify(first.body.rows);
      state.revoked = true;
      await api.get(url).set('Authorization', auth).expect(403);
      state.revoked = false;
      now = expiry;
      await api.get(url).set('Authorization', auth).expect(403);
      now = start;
      store.db.prepare("UPDATE applications SET status='withdrawn' WHERE id=?").run(id);
      await api.get(url).set('Authorization', auth).expect(403);
      expect(JSON.stringify(first.body.rows)).toBe(retained);
      expect(logs()).toHaveLength(1);
    });
    test('denies pending acceptance, missing or tampered approval bindings and replaced sessions', async () => {
      const api = request(instance.app);
      state.accepted = false;
      await api.get(url).set('Authorization', auth).expect(403);
      state.accepted = true;
      const application = store.application(id)!;
      store.db.prepare('UPDATE applications SET binding=NULL WHERE id=?').run(id);
      await api.get(url).set('Authorization', auth).expect(403);
      store.db.prepare('UPDATE applications SET binding=? WHERE id=?').run('{}', id);
      await api.get(url).set('Authorization', auth).expect(403);
      store.db
        .prepare('UPDATE applications SET binding=?,terms=? WHERE id=?')
        .run(application.binding, application.terms + ' ', id);
      await api.get(url).set('Authorization', auth).expect(403);
      const modified = JSON.parse(application.terms!);
      modified.salt = '0x' + 'cd'.repeat(32);
      store.db
        .prepare('UPDATE applications SET terms=? WHERE id=?')
        .run(JSON.stringify(modified), id);
      await api.get(url).set('Authorization', auth).expect(403);
      delete modified.salt;
      store.db
        .prepare('UPDATE applications SET terms=? WHERE id=?')
        .run(JSON.stringify(modified), id);
      await api.get(url).set('Authorization', auth).expect(403);
      store.db.prepare('UPDATE applications SET terms=? WHERE id=?').run(application.terms, id);
      await api.post('/api/logout').set('Authorization', auth).expect(204);
      await api.get(url).set('Authorization', auth).expect(401);
      expect(logs()).toHaveLength(0);
    });
    test('fails closed on unavailable RPC, changed bytes or failed audit insert', async () => {
      const api = request(instance.app);
      failRpc = true;
      await api.get(url).set('Authorization', auth).expect(503);
      failRpc = false;
      store.db.exec(
        "CREATE TRIGGER reject_release BEFORE INSERT ON releases BEGIN SELECT RAISE(ABORT,'test failure'); END"
      );
      await api.get(url).set('Authorization', auth).expect(403);
      store.db.exec('DROP TRIGGER reject_release');
      writeFileSync(join(dir, 'private', 'energy.csv'), 'sample,value\nsynthetic-01,999\n');
      await api.get(url).set('Authorization', auth).expect(403);
      expect(logs()).toHaveLength(0);
    });
  }
);
