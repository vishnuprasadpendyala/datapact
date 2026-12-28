import Database from 'better-sqlite3';
import { mkdirSync, writeFileSync } from 'node:fs';
import { readBoundedFile } from './bounded-file.js';
import { resolve } from 'node:path';
import { hash } from './core.js';
import {
  parseDatasetCsv,
  publicDatasets,
  publicMetadata,
  PUBLIC_VERSION,
  type DatasetMode,
} from './research-datasets.js';
export const datasetIds = ['climate', 'energy', 'mobility'] as const;
export const datasetTitles: Record<string, string> = {
  climate: 'Climate',
  energy: 'Energy',
  mobility: 'Mobility',
};
export type Dataset = {
  id: string;
  title: string;
  version: string;
  digest: string;
  description?: string;
  source?: string;
  sourceUrl?: string;
  license?: string;
  licenseUrl?: string;
  coverage?: string;
};
export type Application = {
  id: string;
  dataset: string;
  receiver: string;
  purpose: string;
  duration: number;
  status: 'pending' | 'approved' | 'rejected' | 'withdrawn';
  assessment: string | null;
  terms: string | null;
  binding: string | null;
};
export type Store = ReturnType<typeof openStore>;
/**
 * Opens the institutional SQLite repository and prepares its prepared CSV files.
 * Existing files are checked, not silently overwritten. The caller must protect
 * the storage directory using appropriate operating-system access controls.
 * @param storageDir - Directory for the SQLite database and private CSV copies.
 * @param fixtureDir - Directory containing the prepared input files.
 * @param stage - Schema feature level: reviews from 3, release records from 5.
 * @returns Repository operations and an explicit close method.
 */
export function openStore(
  storageDir: string,
  fixtureDir: string,
  stage: number,
  mode: DatasetMode = 'synthetic'
) {
  const dataVersion = mode === 'public' ? PUBLIC_VERSION : '1';
  const title = (id: keyof typeof publicDatasets) =>
    mode === 'public' ? publicDatasets[id].title : datasetTitles[id];
  const enrich = (d: Dataset): Dataset =>
    d.version === PUBLIC_VERSION
      ? { ...d, ...publicMetadata(d.id as keyof typeof publicDatasets) }
      : d;
  mkdirSync(storageDir, { recursive: true });
  const db = new Database(resolve(storageDir, 'datapact.sqlite'));
  try {
    db.pragma('foreign_keys = ON');
    const version = db.pragma('user_version', { simple: true });
    if (version !== 0 && version !== 1)
      throw Error('Unsupported database schema; preserve a backup and migrate explicitly');
    if (
      version === 0 &&
      db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('datasets','applications','reviews','releases')"
        )
        .get()
    )
      throw Error(
        'Unversioned existing store; preserve a backup and use a fresh store or migrate explicitly'
      );
    db.transaction(() => {
      db.exec(`CREATE TABLE IF NOT EXISTS datasets(id TEXT PRIMARY KEY,title TEXT NOT NULL,version TEXT NOT NULL,digest TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS applications(id TEXT PRIMARY KEY,dataset TEXT NOT NULL REFERENCES datasets(id),receiver TEXT NOT NULL,purpose TEXT NOT NULL,duration INTEGER NOT NULL CHECK(duration BETWEEN 1 AND 30),status TEXT NOT NULL CHECK(status IN ('pending','approved','rejected','withdrawn')),assessment TEXT,terms TEXT,binding TEXT);`);
      if (stage >= 3)
        db.exec(
          `CREATE TABLE IF NOT EXISTS reviews(id TEXT PRIMARY KEY, application TEXT NOT NULL REFERENCES applications(id), decision TEXT NOT NULL CHECK(decision IN ('approved','rejected','withdrawn')), assessment TEXT NOT NULL, reviewed_at INTEGER NOT NULL);`
        );
      if (stage >= 5)
        db.exec(
          `CREATE TABLE IF NOT EXISTS releases(id TEXT PRIMARY KEY, agreement TEXT NOT NULL, dataset TEXT NOT NULL, version TEXT NOT NULL, receiver TEXT NOT NULL, offset INTEGER NOT NULL, row_count INTEGER NOT NULL, released_at INTEGER NOT NULL);`
        );
      // Check expected column names and foreign-key integrity; this is not a full schema audit.
      const columns = (name: string) =>
        (
          db.pragma(`table_info(${name})`) as {
            name: string;
          }[]
        )
          .map((c) => c.name)
          .join(',');
      if (
        columns('datasets') !== 'id,title,version,digest' ||
        columns('applications') !==
          'id,dataset,receiver,purpose,duration,status,assessment,terms,binding'
      )
        throw Error('Incompatible schema; use a fresh store after preserving the old one');
      if (stage >= 3 && columns('reviews') !== 'id,application,decision,assessment,reviewed_at')
        throw Error('Incompatible review schema');
      if (
        stage >= 5 &&
        columns('releases') !== 'id,agreement,dataset,version,receiver,offset,row_count,released_at'
      )
        throw Error('Incompatible release schema');
      if ((db.pragma('foreign_key_check') as unknown[]).length)
        throw Error('Database foreign-key integrity check failed');
      for (const id of datasetIds) {
        const path = resolve(storageDir, id + '.csv');
        const existing = db.prepare('SELECT digest,version FROM datasets WHERE id=?').get(id) as
          | {
              digest: string;
              version: string;
            }
          | undefined;
        if (existing) {
          if (existing.version !== dataVersion)
            throw Error('Dataset mode mismatch; use a new store');
          const bytes = readBoundedFile(path);
          if (hash(bytes) !== existing.digest)
            throw Error('Registered dataset integrity check failed');
          parseDatasetCsv(bytes, id as keyof typeof publicDatasets, dataVersion);
          continue;
        }
        const fixture = readBoundedFile(resolve(fixtureDir, id + '.csv'));
        parseDatasetCsv(fixture, id, dataVersion);
        try {
          writeFileSync(path, fixture, { flag: 'wx', mode: 0o600 });
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
        }
        if (hash(readBoundedFile(path)) !== hash(fixture))
          throw Error('Unregistered dataset differs from fixture; preserve and inspect the store');
        // Prepared private file is not published until the sender registers it.
      }
      if (
        new Set(datasetIds.map((id) => hash(readBoundedFile(resolve(storageDir, id + '.csv')))))
          .size !== datasetIds.length
      )
        throw Error('Datasets must have distinct fingerprints');
      db.pragma('user_version = 1');
    })();
  } catch (error) {
    db.close();
    throw error;
  }
  return {
    db,
    dataset(id: string) {
      if (!(datasetIds as readonly string[]).includes(id)) return undefined;
      const d = db.prepare('SELECT * FROM datasets WHERE id=?').get(id) as Dataset | undefined;
      return d ? enrich(d) : undefined;
    },
    /** Publish only an allowlisted, integrity-checked fixture; never change an existing version. */
    register(id: string) {
      if (!(datasetIds as readonly string[]).includes(id)) throw Error('Unknown dataset');
      const bytes = readBoundedFile(resolve(storageDir, id + '.csv'));
      parseDatasetCsv(bytes, id as keyof typeof publicDatasets, dataVersion);
      const digest = hash(bytes);
      if (digest !== hash(readBoundedFile(resolve(fixtureDir, id + '.csv'))))
        throw Error('Fixture integrity mismatch');
      const existing = db.prepare('SELECT * FROM datasets WHERE id=?').get(id) as
        | Dataset
        | undefined;
      if (existing) {
        if (existing.version !== dataVersion || existing.digest !== digest)
          throw Error('Registered dataset integrity mismatch');
        return enrich(existing);
      }
      if (db.prepare('SELECT 1 FROM datasets WHERE digest=? AND id<>?').get(digest, id))
        throw Error('Dataset fingerprints must be distinct');
      db.prepare('INSERT INTO datasets VALUES(?,?,?,?)').run(
        id,
        title(id as keyof typeof publicDatasets),
        dataVersion,
        digest
      );
      return enrich({
        id,
        title: title(id as keyof typeof publicDatasets),
        version: dataVersion,
        digest,
      });
    },
    registrationOptions() {
      return datasetIds.map((id) => ({
        id,
        title: title(id),
        registered: !!db.prepare('SELECT 1 FROM datasets WHERE id=?').get(id),
      }));
    },
    application(id: string) {
      return db.prepare('SELECT * FROM applications WHERE id=?').get(id) as Application | undefined;
    },
    /** Returns metadata only; CSV contents remain in the repository. */
    catalogue() {
      return (
        db
          .prepare('SELECT id,title,version,digest FROM datasets WHERE id IN (?,?,?) ORDER BY id')
          .all(...datasetIds) as Dataset[]
      ).map(enrich);
    },
    bytes(id: string) {
      if (!(datasetIds as readonly string[]).includes(id)) throw Error('Unknown dataset');
      return readBoundedFile(resolve(storageDir, id + '.csv'));
    },
    close() {
      db.close();
    },
  };
}
