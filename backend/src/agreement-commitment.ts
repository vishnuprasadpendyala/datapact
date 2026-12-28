import type { Roles } from './config.js';
import type { Application, Dataset } from './storage.js';
import { hash } from './core.js';
import { PUBLIC_VERSION, publicTerms } from './research-datasets.js';

export type Binding = {
  id: string;
  datasetHash: string;
  termsHash: string;
  expiry: number;
  receiver: string;
  chainId: number;
  contract: string;
};

const conditions = 'Read-only research access; no redistribution; future access may be withdrawn.';

/**
 * Constructs the exact readable terms and binding used by approval and verification.
 * Property ordering and UTF-8 SHA-256 encoding are part of the commitment format;
 * altering the serialisation would invalidate existing agreement fingerprints.
 * @param application - Agreement identifier, dataset identifier and research purpose.
 * @param dataset - Registered version and SHA-256 dataset fingerprint.
 * @param roles - Intended receiver, chain ID and registry address.
 * @param expiry - Absolute expiry in Unix seconds.
 * @param salt - Version-2 confidential random salt; omitted only for legacy verification.
 * @returns Exact JSON terms and the corresponding binding object.
 * @remarks A matching fingerprint establishes integrity, not the truth or legality of the terms.
 */
export function buildAgreementCommitment(
  application: Pick<Application, 'id' | 'dataset' | 'purpose'>,
  dataset: Pick<Dataset, 'version' | 'digest'>,
  roles: Pick<Roles, 'receiver' | 'chainId' | 'contract'>,
  expiry: number,
  salt?: string
): { terms: string; binding: Binding } {
  if (salt !== undefined && !/^0x[0-9a-f]{64}$/.test(salt)) throw Error('Invalid commitment salt');
  const terms = JSON.stringify({
    id: application.id,
    dataset: application.dataset,
    version: dataset.version,
    datasetHash: dataset.digest,
    receiver: roles.receiver,
    chainId: roles.chainId,
    contract: roles.contract,
    expiry,
    purpose: application.purpose,
    conditions: dataset.version === PUBLIC_VERSION ? publicTerms : conditions,
    ...(salt === undefined ? {} : { commitmentVersion: 2, salt }),
  });
  const binding: Binding = {
    id: application.id,
    datasetHash: dataset.digest,
    termsHash: hash(terms),
    expiry,
    receiver: roles.receiver,
    chainId: roles.chainId,
    contract: roles.contract,
  };
  return { terms, binding };
}

/** Recognise the exact legacy format or the version-2 confidential random salt.
 * Version markers and salts are part of the hashed terms, never sent on-chain.
 */
export function readCommitmentSalt(terms: string): string | undefined {
  const value: unknown = JSON.parse(terms);
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid terms');
  const record = value as Record<string, unknown>;
  if (!Object.hasOwn(record, 'commitmentVersion') && !Object.hasOwn(record, 'salt'))
    return undefined;
  if (
    record.commitmentVersion !== 2 ||
    typeof record.salt !== 'string' ||
    !/^0x[0-9a-f]{64}$/.test(record.salt)
  )
    throw Error('Invalid commitment salt');
  return record.salt;
}
