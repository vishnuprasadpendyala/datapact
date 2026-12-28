import { expect, test } from 'vitest';
import { sha256, toUtf8Bytes } from 'ethers';
import { approvedBinding } from './commitment.js';
import type { Application, Dataset } from './types.js';

test('independent browser verifier matches both exact commitment formats and rejects tampering', () => {
  const config = {
    sender: '0x' + '11'.repeat(20),
    receiver: '0x' + '22'.repeat(20),
    contract: '0x' + '33'.repeat(20),
    chainId: 11155111,
    codeHash: '0x' + '44'.repeat(32),
  };
  const id = '0x' + '55'.repeat(32);
  const dataset: Dataset = {
    id: 'energy',
    title: 'Energy',
    version: 'public-1',
    digest: '0x' + '66'.repeat(32),
  };
  const purpose = 'Research';
  const expiry = 1798500000;
  const base = {
    id,
    dataset: 'energy',
    version: dataset.version,
    datasetHash: dataset.digest,
    receiver: config.receiver,
    chainId: config.chainId,
    contract: config.contract,
    expiry,
    purpose,
    conditions:
      'Read-only access through DataPact; future platform access may be withdrawn. Public source data remains available under its original licence; cite the World Bank and data providers.',
  };
  for (const extra of [{}, { commitmentVersion: 2, salt: '0x' + 'ab'.repeat(32) }]) {
    const terms = JSON.stringify({ ...base, ...extra });
    const binding = {
      id,
      datasetHash: dataset.digest,
      termsHash: sha256(toUtf8Bytes(terms)),
      expiry,
      receiver: config.receiver,
      chainId: config.chainId,
      contract: config.contract,
    };
    const a: Application = {
      id,
      dataset: 'energy',
      receiver: config.receiver,
      purpose,
      duration: 7,
      status: 'approved',
      terms,
      binding: JSON.stringify(binding),
    };
    expect(approvedBinding(a, dataset, config)).toEqual(binding);
    expect(() =>
      approvedBinding(
        {
          ...a,
          terms: JSON.stringify({ ...base, commitmentVersion: 2, salt: '0x' + 'cd'.repeat(32) }),
        },
        dataset,
        config
      )
    ).toThrow();
    expect(() =>
      approvedBinding(
        { ...a, terms: JSON.stringify({ ...base, commitmentVersion: 2 }) },
        dataset,
        config
      )
    ).toThrow();
  }
});
