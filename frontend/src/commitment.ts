import { sha256, toUtf8Bytes } from 'ethers';
import type { Application, Dataset } from './types.js';

export type Deployment = {
  sender: string;
  receiver: string;
  chainId: number;
  contract: string;
  codeHash: string;
};
export type Binding = {
  id: string;
  datasetHash: string;
  termsHash: string;
  expiry: number;
  receiver: string;
  chainId: number;
  contract: string;
};
const fingerprint = /^0x[0-9a-f]{64}$/;
const conditions = 'Read-only research access; no redistribution; future access may be withdrawn.';
const publicTerms =
  'Read-only access through DataPact; future platform access may be withdrawn. Public source data remains available under its original licence; cite the World Bank and data providers.';
const hash = (value: string) => sha256(toUtf8Bytes(value));
// Reconstruct the commitment independently before requesting a wallet signature.
export function approvedBinding(a: Application, d: Dataset, config: Deployment): Binding {
  if (
    !a.binding ||
    !a.terms ||
    !fingerprint.test(a.id) ||
    !fingerprint.test(d.digest) ||
    a.receiver !== config.receiver ||
    a.dataset !== d.id ||
    !['approved', 'withdrawn'].includes(a.status)
  ) {
    throw Error('A matching institutional approval is required.');
  }
  const b = JSON.parse(a.binding) as Binding;
  if (!b || !Number.isSafeInteger(b.expiry) || b.expiry <= 0)
    throw Error('Invalid approval expiry.');
  const raw: unknown = JSON.parse(a.terms);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw Error('Invalid terms.');
  const fields = raw as Record<string, unknown>;
  const legacy = !Object.hasOwn(fields, 'commitmentVersion') && !Object.hasOwn(fields, 'salt');
  if (
    !legacy &&
    (fields.commitmentVersion !== 2 ||
      typeof fields.salt !== 'string' ||
      !fingerprint.test(fields.salt))
  )
    throw Error('Invalid commitment salt.');
  const terms = JSON.stringify({
    id: a.id,
    dataset: a.dataset,
    version: d.version,
    datasetHash: d.digest,
    receiver: config.receiver,
    chainId: config.chainId,
    contract: config.contract,
    expiry: b.expiry,
    purpose: a.purpose,
    conditions: d.version === 'public-1' ? publicTerms : conditions,
    ...(legacy ? {} : { commitmentVersion: 2, salt: fields.salt }),
  });
  const expected: Binding = {
    id: a.id,
    datasetHash: d.digest,
    termsHash: hash(terms),
    expiry: b.expiry,
    receiver: config.receiver,
    chainId: config.chainId,
    contract: config.contract,
  };
  if (a.terms !== terms || a.binding !== JSON.stringify(expected))
    throw Error('Approval or terms fingerprint mismatch.');
  return expected;
}
