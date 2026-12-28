import { expect, test } from 'vitest';
import { buildAgreementCommitment, readCommitmentSalt } from './agreement-commitment.js';

test('preserves the original exact terms and binding serialization', () => {
  const result = buildAgreementCommitment(
    { id: '0x' + '11'.repeat(32), dataset: 'energy', purpose: 'Synthetic research' },
    { version: '1', digest: '0x' + '22'.repeat(32) },
    { receiver: '0x' + '33'.repeat(20), chainId: 31337, contract: '0x' + '44'.repeat(20) },
    1700086400
  );
  expect(result.terms).toBe(
    '{"id":"0x1111111111111111111111111111111111111111111111111111111111111111","dataset":"energy","version":"1","datasetHash":"0x2222222222222222222222222222222222222222222222222222222222222222","receiver":"0x3333333333333333333333333333333333333333","chainId":31337,"contract":"0x4444444444444444444444444444444444444444","expiry":1700086400,"purpose":"Synthetic research","conditions":"Read-only research access; no redistribution; future access may be withdrawn."}'
  );
  expect(JSON.stringify(result.binding)).toBe(
    '{"id":"0x1111111111111111111111111111111111111111111111111111111111111111","datasetHash":"0x2222222222222222222222222222222222222222222222222222222222222222","termsHash":"0x9ab3d10dbb94865fe3a904d270e2fd6ba5ed0610ae6f420441589add6d941dde","expiry":1700086400,"receiver":"0x3333333333333333333333333333333333333333","chainId":31337,"contract":"0x4444444444444444444444444444444444444444"}'
  );
});

test('version 2 commits the random salt without changing the on-chain binding shape', () => {
  const application = { id: '0x' + '11'.repeat(32), dataset: 'energy', purpose: 'Research' };
  const dataset = { version: 'public-1', digest: '0x' + '22'.repeat(32) };
  const roles = {
    receiver: '0x' + '33'.repeat(20),
    chainId: 31337,
    contract: '0x' + '44'.repeat(20),
  };
  const expiry = 1700086400;
  const first = buildAgreementCommitment(
    application,
    dataset,
    roles,
    expiry,
    '0x' + 'ab'.repeat(32)
  );
  const second = buildAgreementCommitment(
    application,
    dataset,
    roles,
    expiry,
    '0x' + 'cd'.repeat(32)
  );
  expect(readCommitmentSalt(first.terms)).toBe('0x' + 'ab'.repeat(32));
  expect(first.binding.termsHash).not.toBe(second.binding.termsHash);
  expect(Object.keys(first.binding)).toEqual(Object.keys(second.binding));
  expect(first.binding).not.toHaveProperty('salt');
  expect(
    buildAgreementCommitment(application, dataset, roles, expiry, readCommitmentSalt(first.terms))
  ).toEqual(first);
  expect(
    readCommitmentSalt(buildAgreementCommitment(application, dataset, roles, expiry).terms)
  ).toBeUndefined();
  for (const invalid of [
    { commitmentVersion: 2 },
    { salt: '0x' + 'ab'.repeat(32) },
    { commitmentVersion: 1, salt: '0x' + 'ab'.repeat(32) },
    { commitmentVersion: 2, salt: 'short' },
  ]) {
    expect(() => readCommitmentSalt(JSON.stringify(invalid))).toThrow();
  }
});
