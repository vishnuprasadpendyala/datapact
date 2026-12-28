import type { Express } from 'express';
import type { Roles } from './config.js';
import type { Store } from './storage.js';
import { hash, token } from './core.js';
import { buildAgreementCommitment } from './agreement-commitment.js';
/** Parses a non-negative, safe integer offset; absent input uses the supplied fallback. */
export function pageOffset(value: unknown, fallback = 0) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^\d+$/.test(value)) throw Error('Invalid offset');
  const n = Number(value);
  if (!Number.isSafeInteger(n)) throw Error('Invalid offset');
  return n;
}
const assessmentFields = ['purpose', 'minimisation', 'risks', 'safeguards', 'rationale'] as const;
/**
 * Installs institutional application and review routes behind authentication.
 * Approval decisions and review history are persisted in the same transaction.
 * Review history is institution-controlled evidence, not an immutable ledger.
 * @param app - Authenticated Express application.
 * @param store - Institutional dataset and application repository.
 * @param roles - Configured sender, receiver and registry.
 * @param now - Clock returning Unix seconds.
 */
export function installGovernance(app: Express, store: Store, roles: Roles, now: () => number) {
  const { db } = store;
  const { sender, receiver, contract } = roles;
  app.post('/api/applications', (req, res) => {
    if (res.locals.wallet !== receiver) return res.sendStatus(403);
    const { dataset, purpose, duration } = req.body ?? {};
    if (
      typeof dataset !== 'string' ||
      !store.dataset(dataset) ||
      typeof purpose !== 'string' ||
      !purpose.trim() ||
      purpose.length > 1000 ||
      !Number.isInteger(duration) ||
      duration < 1 ||
      duration > 30
    )
      return res.sendStatus(400);
    const id = '0x' + token();
    db.prepare('INSERT INTO applications VALUES(?,?,?,?,?,?,?,?,?)').run(
      id,
      dataset,
      receiver,
      purpose.trim(),
      duration,
      'pending',
      null,
      null,
      null
    );
    res.status(201).json({ id });
  });
  app.get('/api/applications', (req, res) => {
    const offset = pageOffset(req.query.offset);
    const view = req.query.view;
    if (view !== undefined && view !== 'agreements' && view !== 'pending')
      return res.sendStatus(400);
    if (view === 'pending' && res.locals.wallet !== sender) return res.sendStatus(403);
    // SQL clause is selected from fixed strings, never from user input.
    const filter =
      view === 'agreements'
        ? " AND status IN ('approved','withdrawn')"
        : view === 'pending'
          ? " AND status='pending'"
          : '';
    res.json(
      res.locals.wallet === sender
        ? db
            .prepare(
              'SELECT * FROM applications WHERE 1=1' +
                filter +
                ' ORDER BY rowid DESC LIMIT 20 OFFSET ?'
            )
            .all(offset)
        : db
            .prepare(
              'SELECT id,dataset,receiver,purpose,duration,status,terms,binding FROM applications WHERE receiver=?' +
                filter +
                ' ORDER BY rowid DESC LIMIT 20 OFFSET ?'
            )
            .all(receiver, offset)
    );
  });
  app.get('/api/applications/:id', (req, res) => {
    const a = store.application(req.params.id);
    if (!a) return res.sendStatus(404);
    if (res.locals.wallet === sender) return res.json(a);
    if (a.receiver !== res.locals.wallet) return res.sendStatus(403);
    const { assessment: _internal, ...visible } = a;
    res.json(visible);
  });
  app.get('/api/applications/:id/reviews', (req, res) => {
    if (res.locals.wallet !== sender) return res.sendStatus(403);
    if (!store.application(req.params.id)) return res.sendStatus(404);
    res.json(
      db
        .prepare(
          'SELECT decision,assessment,reviewed_at FROM reviews WHERE application=? ORDER BY rowid DESC LIMIT 20 OFFSET ?'
        )
        .all(req.params.id, pageOffset(req.query.offset))
    );
  });
  /** Agreement evidence is role-scoped; internal privacy assessments are not exposed here. */
  app.get('/api/applications/:id/evidence', (req, res) => {
    const a = store.application(req.params.id);
    if (!a) return res.sendStatus(404);
    if (res.locals.wallet !== sender && res.locals.wallet !== a.receiver)
      return res.sendStatus(403);
    const offset = pageOffset(req.query.offset);
    if (Object.keys(req.query).some((key) => key !== 'offset')) return res.sendStatus(400);
    const decisions = db
      .prepare(
        'SELECT decision,reviewed_at FROM reviews WHERE application=? ORDER BY rowid DESC LIMIT 20 OFFSET ?'
      )
      .all(a.id, offset);
    const releases = db
      .prepare(
        'SELECT dataset,version,offset,row_count,released_at FROM releases WHERE agreement=? AND receiver=? ORDER BY rowid DESC LIMIT 20 OFFSET ?'
      )
      .all(a.id, a.receiver, offset);
    const totals = db
      .prepare(
        'SELECT COUNT(*) AS pages, COALESCE(SUM(row_count),0) AS rows FROM releases WHERE agreement=? AND receiver=?'
      )
      .get(a.id, a.receiver);
    res.json({ status: a.status, decisions, releases, totals, offset });
  });
  app.post('/api/applications/:id/review', (req, res) => {
    if (res.locals.wallet !== sender) return res.sendStatus(403);
    const a = store.application(req.params.id);
    if (!a) return res.sendStatus(404);
    const { decision, assessment: fields } = req.body ?? {};
    if (decision === 'withdrawn' && a.status === 'approved') {
      // A withdrawal records its own rationale; preserve the original assessment.
      const rationale = fields?.rationale;
      if (typeof rationale !== 'string' || !rationale.trim() || rationale.length > 400)
        return res.sendStatus(400);
      db.transaction(() => {
        db.prepare('UPDATE applications SET status=? WHERE id=?').run(decision, a.id);
        db.prepare('INSERT INTO reviews VALUES(?,?,?,?,?)').run(
          token(),
          a.id,
          decision,
          JSON.stringify({ rationale: rationale.trim() }),
          now()
        );
      })();
      return res.sendStatus(204);
    }
    if (
      !fields ||
      !assessmentFields.every(
        (k) => typeof fields[k] === 'string' && fields[k].trim() && fields[k].length <= 400
      )
    )
      return res.sendStatus(400);
    const assessment = JSON.stringify(
      Object.fromEntries(assessmentFields.map((k) => [k, fields[k].trim()]))
    );
    if (a.status !== 'pending' || !['approved', 'rejected'].includes(decision))
      return res.sendStatus(409);
    let terms: string | null = null,
      binding: string | null = null;
    if (decision === 'approved') {
      if (contract === '0x0000000000000000000000000000000000000000')
        return res
          .status(409)
          .json({ error: 'Configure the intended registry address before approval' });
      const d = store.dataset(a.dataset);
      if (!d || hash(store.bytes(d.id)) !== d.digest) return res.sendStatus(409);
      // The access period starts at institutional approval, not wallet acceptance.
      const expiry = now() + a.duration * 86400;
      const commitment = buildAgreementCommitment(a, d, roles, expiry, '0x' + token());
      terms = commitment.terms;
      binding = JSON.stringify(commitment.binding);
    }
    db.transaction(() => {
      db.prepare('UPDATE applications SET status=?,assessment=?,terms=?,binding=? WHERE id=?').run(
        decision,
        assessment,
        terms,
        binding,
        a.id
      );
      db.prepare('INSERT INTO reviews VALUES(?,?,?,?,?)').run(
        token(),
        a.id,
        decision,
        assessment,
        now()
      );
    })();
    res.sendStatus(204);
  });
}
