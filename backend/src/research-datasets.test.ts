import { expect, test } from 'vitest';
import {
  parseDatasetCsv,
  publicMetadata,
  PUBLIC_VERSION,
  publicTerms,
  readDatasetMode,
} from './research-datasets.js';
import { buildAgreementCommitment } from './agreement-commitment.js';

// Fabricated schema test values, not observations from the source.
const parse = (rows: string) =>
  parseDatasetCsv(
    Buffer.from('country_code,year,electricity_access_percent\n' + rows),
    'energy',
    PUBLIC_VERSION
  );
test('validates bounded numeric public data and rejects wrong schema, unknown countries and duplicates', () => {
  expect(parse('SWE,2020,85.5\nNOR,2023,100\n').rows).toEqual([
    ['SWE', '2020', '85.5'],
    ['NOR', '2023', '100'],
  ]);
  for (const invalid of [
    'SWE,2020,101',
    'SWE,2020,-1',
    'SWE,2024,100',
    'XXX,2020,99',
    'SWE,2020,1e2',
    'SWE,2020,1\nSWE,2020,2',
    'SWE,2020,=1',
    'SWE,2020,1,2',
  ])
    expect(() => parse(invalid)).toThrow();
  expect(() =>
    parseDatasetCsv(Buffer.from('sample,value\nsynthetic-01,1'), 'energy', PUBLIC_VERSION)
  ).toThrow();
  expect(() => readDatasetMode('unknown')).toThrow();
  expect(publicMetadata('energy').sourceUrl).toContain('EG.ELC.ACCS.ZS');
});
test('public agreement conditions preserve the public source licence', () => {
  const commitment = buildAgreementCommitment(
    { id: '0x' + '11'.repeat(32), dataset: 'energy', purpose: 'Energy access research' },
    { version: PUBLIC_VERSION, digest: '0x' + '22'.repeat(32) },
    { receiver: '0x' + '33'.repeat(20), chainId: 31337, contract: '0x' + '44'.repeat(20) },
    1700086400
  );
  expect(JSON.parse(commitment.terms).conditions).toBe(publicTerms);
  expect(JSON.parse(commitment.terms).conditions).not.toContain('no redistribution');
});
