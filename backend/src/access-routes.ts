import type { Express, Request } from 'express';
import { VerificationUnavailable, type createPermissionService } from './permission.js';

export type Permission = ReturnType<typeof createPermissionService>;
export type SessionValid = (req: Request, wallet: string) => boolean;

/**
 * Exposes a point-in-time permission decision, not a dataset release or reusable grant.
 * @param app - Authenticated Express application.
 * @param prepare - Request-specific permission preparation function.
 * @param valid - Current session validation callback.
 */
export function installPermissionRoute(app: Express, prepare: Permission, valid: SessionValid) {
  app.get('/api/permission/:id', async (req, res) => {
    const wallet = res.locals.wallet as string;
    try {
      const authorise = await prepare(req.params.id, wallet);
      authorise(() => valid(req, wallet));
      res.json({ permitted: true });
    } catch (error) {
      res.sendStatus(
        !valid(req, wallet) ? 401 : error instanceof VerificationUnavailable ? 503 : 403
      );
    }
  });
}
