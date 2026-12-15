import type { Express, Request } from 'express';
import type { createPermissionService } from './permission.js';

export type Permission = ReturnType<typeof createPermissionService>;
export type SessionValid = (req: Request, wallet: string) => boolean;

/** Exposes a permission decision only; no dataset contents are returned in PBI-04. */
export function installPermissionRoute(app: Express, prepare: Permission, valid: SessionValid) {
  app.get('/api/permission/:id', async (req, res) => {
    const wallet = res.locals.wallet as string;
    try {
      const authorise = await prepare(req.params.id, wallet);
      authorise(() => valid(req, wallet));
      res.json({ permitted: true });
    } catch {
      res.sendStatus(valid(req, wallet) ? 403 : 401);
    }
  });
}
