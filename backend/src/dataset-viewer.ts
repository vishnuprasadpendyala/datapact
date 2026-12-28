import type { Express } from 'express';
import type { Permission, SessionValid } from './access-routes.js';
import type { Store } from './storage.js';
import { parseDatasetCsv, type DatasetId } from './research-datasets.js';
import { token } from './core.js';
import { VerificationUnavailable } from './permission.js';

export const PAGE_SIZE = 20;
const MAX_OFFSET = 65536; // Greater than the possible row count in a bounded CSV.

/** Parse a single canonical offset; reject arrays, objects and unbounded numbers. */
export function readOffset(value: unknown): number {
  if (value === undefined) return 0;
  if (typeof value !== 'string' || !/^(0|[1-9][0-9]{0,4})$/.test(value)) {
    throw Error('Invalid offset');
  }
  const offset = Number(value);
  if (offset > MAX_OFFSET) throw Error('Invalid offset');
  return offset;
}

/**
 * Releases a bounded JSON page of the exact verified CSV bytes.
 * Every request repeats the effective permission check; no reusable grant exists.
 * The release record describes server-authorised disclosure, not actual reading.
 */
export function installDatasetViewer(
  app: Express,
  store: Store,
  prepare: Permission,
  valid: SessionValid,
  now: () => number
) {
  app.get('/api/datasets/:dataset/agreements/:id/rows', async (req, res) => {
    const wallet = res.locals.wallet as string;
    let offset: number;
    try {
      if (Object.keys(req.query).some((key) => key !== 'offset')) throw Error('Unknown query');
      offset = readOffset(req.query.offset);
    } catch {
      return res.sendStatus(400);
    }
    try {
      const authorise = await prepare(req.params.id, wallet);
      if (res.destroyed) return;
      const { d, bytes, b } = authorise(() => valid(req, wallet), req.params.dataset);
      const { rows, columns } = parseDatasetCsv(bytes, d.id as DatasetId, d.version);
      const page = rows.slice(offset, offset + PAGE_SIZE);
      const releasedAt = now();
      if (releasedAt >= b.expiry || !valid(req, wallet)) throw Error('Permission denied');
      const result = {
        dataset: d.id,
        version: d.version,
        offset,
        columns,
        rows: page,
        nextOffset: offset + page.length < rows.length ? offset + page.length : null,
      };
      // No await or second file read between the final check, audit insert and response.
      // Fail closed on audit persistence failure. Empty pages disclose no row values.
      store.db
        .prepare('INSERT INTO releases VALUES(?,?,?,?,?,?,?,?)')
        .run(token(), b.id, d.id, d.version, wallet, offset, page.length, releasedAt);
      res.set('Cache-Control', 'no-store');
      res.set('X-Content-Type-Options', 'nosniff');
      return res.json(result);
    } catch (error) {
      if (!res.headersSent && !res.destroyed)
        return res.sendStatus(
          !valid(req, wallet) ? 401 : error instanceof VerificationUnavailable ? 503 : 403
        );
    }
  });
}
