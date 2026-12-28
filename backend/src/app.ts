import 'dotenv/config';
import express from 'express';
import { readRoles, type Roles } from './config.js';
import { openStore } from './storage.js';
import { readDatasetMode, type DatasetMode } from './research-datasets.js';
import { installAuthentication } from './authentication.js';
import { installAdmin } from './admin.js';
import { installGovernance } from './governance.js';
import { createChainReader, type ChainReader } from './blockchain.js';
import { createPermissionService } from './permission.js';
import { installDatasetViewer } from './dataset-viewer.js';
import { installPermissionRoute } from './access-routes.js';

type Options = {
  storageDir?: string;
  fixtureDir?: string;
  datasetMode?: DatasetMode;
  now?: () => number;
  roles?: Partial<Roles>;
  origin?: string;
  chain?: ChainReader;
  deadlineMs?: number;
  rpcUrl?: string;
  codeHash?: string;
};

/**
 * Creates the Express application and owns its repository, sessions and RPC reader.
 * @param options - Optional configuration and isolated test dependencies.
 * @returns Express application and an idempotent cleanup operation.
 */
export function createApp(options: Options = {}) {
  // Retain PBI-03's unconfigured-registry 409 behaviour. Permission fails closed.
  const roles = readRoles(3, options.roles);
  const now = options.now ?? (() => Math.floor(Date.now() / 1000));
  const codeHash = options.codeHash ?? process.env.CONTRACT_CODE_HASH ?? '';
  const chain =
    options.chain ??
    createChainReader(roles, options.rpcUrl ?? process.env.RPC_URL ?? '', codeHash);
  const store = (() => {
    try {
      return openStore(
        options.storageDir ?? (process.env.STORAGE_DIR || 'storage/private'),
        options.fixtureDir ?? (process.env.FIXTURE_DIR || 'fixtures'),
        5,
        options.datasetMode ??
          (options.fixtureDir ? 'synthetic' : readDatasetMode(process.env.DATASET_MODE))
      );
    } catch (error) {
      chain.close();
      throw error;
    }
  })();
  const app = express();
  app.disable('x-powered-by');
  app.disable('etag');
  app.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({ limit: '16kb' }));
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  const authentication = installAuthentication(app, { ...roles, now, origin: options.origin });
  app.get('/api/config', (_req, res) => res.json({ ...roles, codeHash }));
  app.get('/api/datasets', (_req, res) => res.json(store.catalogue()));
  app.get('/api/dataset-registration', (_req, res) => {
    if (res.locals.wallet !== roles.sender) return res.sendStatus(403);
    res.json(store.registrationOptions());
  });
  app.post('/api/dataset-registration', (req, res) => {
    if (res.locals.wallet !== roles.sender) return res.sendStatus(403);
    const id = req.body?.id;
    if (typeof id !== 'string' || !store.registrationOptions().some((d) => d.id === id))
      return res.sendStatus(400);
    try {
      return res.status(200).json(store.register(id));
    } catch {
      return res.sendStatus(409);
    }
  });
  installGovernance(app, store, roles, now);
  installAdmin(app, store, roles);
  const prepare = createPermissionService(store, roles, chain, now, options.deadlineMs);
  installPermissionRoute(app, prepare, authentication.sessionValid);
  installDatasetViewer(app, store, prepare, authentication.sessionValid, now);
  app.use((_req, res) => res.sendStatus(404));
  app.use(
    (_err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) =>
      res.sendStatus(400)
  );
  let closed = false;
  return {
    app,
    close() {
      if (closed) return;
      closed = true;
      authentication.close();
      chain.close();
      store.close();
    },
  };
}
