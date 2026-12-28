import { test, expect } from 'vitest';
import Database from 'better-sqlite3';
import { mkdtempSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { openStore } from './storage.js';
test('synthetic store registers three fixtures, preserves metadata and enforces constraints', () => {
  const dir = mkdtempSync(join(tmpdir(), 'datapact-storage-'));
  let store: ReturnType<typeof openStore> | undefined;
  try {
    store = openStore(dir, resolve('fixtures'), 1);
    expect(store.catalogue()).toHaveLength(0);
    for (const id of ['climate', 'energy', 'mobility']) store.register(id);
    expect(store.catalogue()).toHaveLength(3);
    expect(new Set(store.catalogue().map((d: any) => d.digest)).size).toBe(3);
    const first = store.catalogue();
    expect(() =>
      store!.db
        .prepare('INSERT INTO applications VALUES(?,?,?,?,?,?,?,?,?)')
        .run('id', 'missing', 'receiver', 'purpose', 1, 'pending', null, null, null)
    ).toThrow();
    expect(() =>
      store!.db
        .prepare('INSERT INTO applications VALUES(?,?,?,?,?,?,?,?,?)')
        .run('id', 'climate', 'receiver', 'purpose', 31, 'pending', null, null, null)
    ).toThrow();
    store.close();
    store = undefined;
    store = openStore(dir, resolve('fixtures'), 3);
    expect(store.catalogue()).toEqual(first);
    expect(store.db.pragma('user_version', { simple: true })).toBe(1);
  } finally {
    store?.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
test('unversioned databases are preserved and rejected, not silently relabelled', () => {
  const dir = mkdtempSync(join(tmpdir(), 'datapact-legacy-'));
  try {
    const db = new Database(join(dir, 'datapact.sqlite'));
    db.exec('CREATE TABLE datasets(id TEXT PRIMARY KEY)');
    db.close();
    expect(() => openStore(dir, resolve('fixtures'), 1)).toThrow(/Unversioned/);
    const preserved = new Database(join(dir, 'datapact.sqlite'));
    try {
      expect(preserved.pragma('user_version', { simple: true })).toBe(0);
    } finally {
      preserved.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
