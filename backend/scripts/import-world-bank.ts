import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  countries,
  parseDatasetCsv,
  publicDatasets,
  publicMetadata,
  PUBLIC_VERSION,
  type DatasetId,
} from '../src/research-datasets.js';

// Run from backend/. Source snapshots and normalized files remain ignored and private.
const sha256 = (bytes: Buffer) => '0x' + createHash('sha256').update(bytes).digest('hex');
async function readSource(url: string) {
  return execFileSync(
    process.platform === 'win32' ? 'curl.exe' : 'curl',
    ['--fail', '--silent', '--show-error', '--connect-timeout', '15', '--max-time', '120', url],
    { maxBuffer: 2_000_000, timeout: 125_000 }
  );
}
const parent = resolve('storage/private/public-fixtures');
mkdirSync(parent, { recursive: true });
const dir = mkdtempSync(join(parent, 'run-'));
const records = [];
for (const id of Object.keys(publicDatasets) as DatasetId[]) {
  const spec = publicDatasets[id];
  const url = `https://api.worldbank.org/v2/country/${countries.join(';')}/indicator/${spec.indicator}?source=2&date=2010:2023&format=json&per_page=1000`;
  const bytes = await readSource(url);
  const raw = JSON.parse(bytes.toString('utf8'));
  if (
    !Array.isArray(raw) ||
    Number(raw[0]?.pages) !== 1 ||
    !Array.isArray(raw[1]) ||
    Number(raw[0]?.total) !== raw[1].length
  )
    throw Error(`Incomplete source response: ${id}`);
  const rows: string[] = [];
  for (const row of raw[1]) {
    if (
      row.indicator?.id !== spec.indicator ||
      !(countries as readonly string[]).includes(row.countryiso3code) ||
      !/^20(?:1[0-9]|2[0-3])$/.test(row.date)
    )
      throw Error(`Unexpected source observation: ${id}`);
    if (row.value === null) continue;
    if (typeof row.value !== 'number' || !Number.isFinite(row.value) || row.value < 0)
      throw Error(`Invalid source value: ${id}`);
    // JSON numeric values are represented by JS numbers. Reject unsupported representations rather than guessing.
    rows.push(`${row.countryiso3code},${row.date},${row.value}`);
  }
  rows.sort();
  const csv = Buffer.from(`country_code,year,${spec.column}\n${rows.join('\n')}\n`);
  const parsed = parseDatasetCsv(csv, id, PUBLIC_VERSION);
  if (parsed.rows.length < 21) throw Error(`Too few observations for demonstration: ${id}`);
  writeFileSync(join(dir, `${id}.source.json`), bytes, { flag: 'wx', mode: 0o600 });
  writeFileSync(join(dir, `${id}.csv`), csv, { flag: 'wx', mode: 0o600 });
  records.push({
    id,
    ...publicMetadata(id),
    apiUrl: url,
    retrievedAt: new Date().toISOString(),
    rows: parsed.rows.length,
    sourceSha256: sha256(bytes),
    csvSha256: sha256(csv),
    transformation:
      'Selected countries and years; omit missing values; retain numeric observations and sort by country/year.',
  });
}
writeFileSync(
  join(dir, 'manifest.json'),
  JSON.stringify({ version: PUBLIC_VERSION, records }, null, 2) + '\n',
  { flag: 'wx', mode: 0o600 }
);
console.log(JSON.stringify({ fixtureDir: dir, records }, null, 2));
console.log(
  'Import complete. Inspect the sources and manifest before using a NEW private store with DATASET_MODE=public.'
);
