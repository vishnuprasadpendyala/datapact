import type { Express } from 'express';
import type { Roles } from './config.js';
import type { Store } from './storage.js';
import { pageOffset } from './governance.js';

/** Read-only institutional reporting. No dataset rows, secrets or session tokens. */
export function installAdmin(app: Express, store: Store, roles: Roles) {
  const { db } = store;
  app.get('/api/admin/summary', (_req, res) => {
    if (res.locals.wallet !== roles.sender) return res.sendStatus(403);
    const applications = db
      .prepare(
        `SELECT COUNT(*) AS total,
      COUNT(CASE WHEN status='pending' THEN 1 END) AS pending,
      COUNT(CASE WHEN status='approved' THEN 1 END) AS approved,
      COUNT(CASE WHEN status='rejected' THEN 1 END) AS rejected,
      COUNT(CASE WHEN status='withdrawn' THEN 1 END) AS withdrawn
      FROM applications`
      )
      .get();
    const releases = db
      .prepare('SELECT COUNT(*) AS total, COALESCE(SUM(row_count),0) AS rows FROM releases')
      .get();
    res.json({ datasets: store.catalogue().length, applications, releases });
  });
  app.get('/api/admin/releases', (req, res) => {
    if (res.locals.wallet !== roles.sender) return res.sendStatus(403);
    const offset = pageOffset(req.query.offset);
    res.json(
      db
        .prepare(
          `SELECT id,agreement,dataset,version,receiver,offset,row_count,released_at
      FROM releases ORDER BY rowid DESC LIMIT 20 OFFSET ?`
        )
        .all(offset)
    );
  });
}
