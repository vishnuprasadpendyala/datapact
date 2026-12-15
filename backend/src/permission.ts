import { ZeroAddress } from 'ethers';
import type { Roles } from './config.js';
import type { Store } from './storage.js';
import type { AgreementState, ChainReader } from './blockchain.js';
import { hash } from './core.js';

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
const denied = (): never => { throw Error('Permission denied'); };

/** Prepare fresh blockchain evidence; authorise synchronously immediately before release. */
export function createPermissionService(
  store: Store,
  roles: Roles,
  chain: ChainReader,
  now: () => number,
  deadlineMs = 5000,
) {
  return async function prepare(id: string, wallet: string) {
    if (wallet !== roles.receiver || roles.contract === ZeroAddress || !fingerprint.test(id)) return denied();
    const original = store.application(id);
    if (!original || original.status !== 'approved' || original.receiver !== roles.receiver ||
        !original.terms || !original.binding || !Number.isInteger(original.duration) ||
        original.duration < 1 || original.duration > 30) return denied();
    const registered = store.dataset(original.dataset);
    if (!registered || !fingerprint.test(registered.digest)) return denied();

    const binding = JSON.parse(original.binding) as Binding | null;
    if (!binding || !Number.isSafeInteger(binding.expiry) || binding.expiry <= now()) return denied();

    // Reconstruct the canonical terms and binding in the same order used by PBI-03.
    const terms = JSON.stringify({
      id,
      dataset: original.dataset,
      version: registered.version,
      datasetHash: registered.digest,
      receiver: roles.receiver,
      chainId: roles.chainId,
      contract: roles.contract,
      expiry: binding.expiry,
      purpose: original.purpose,
      conditions,
    });
    const expected: Binding = {
      id,
      datasetHash: registered.digest,
      termsHash: hash(terms),
      expiry: binding.expiry,
      receiver: roles.receiver,
      chainId: roles.chainId,
      contract: roles.contract,
    };
    if (original.terms !== terms || original.binding !== JSON.stringify(expected)) return denied();

    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let state: AgreementState;
    try {
      state = await Promise.race([
        chain.readAgreement(id, controller.signal),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            controller.abort();
            reject(Error('RPC deadline exceeded'));
          }, deadlineMs);
        }),
      ]);
    } finally {
      clearTimeout(timer);
      controller.abort();
    }

    let consumed = false;
    return function authorise(sessionValid: () => boolean, requestedDataset?: string) {
      if (consumed) return denied();
      consumed = true;
      if (!sessionValid()) return denied();

      // Re-read local approval and file state after the asynchronous RPC operation.
      const fresh = store.application(id);
      const d = store.dataset(original.dataset);
      if (!fresh || fresh.status !== 'approved' || fresh.receiver !== wallet ||
          fresh.dataset !== original.dataset || fresh.purpose !== original.purpose ||
          fresh.duration !== original.duration || fresh.binding !== original.binding ||
          fresh.terms !== original.terms || !d || d.version !== registered.version ||
          d.digest !== expected.datasetHash || (requestedDataset !== undefined && requestedDataset !== d.id)) {
        return denied();
      }
      if (state.receiver !== wallet || state.datasetHash !== expected.datasetHash ||
          state.termsHash !== expected.termsHash || state.expiry !== BigInt(expected.expiry) ||
          state.accepted !== true || state.revoked !== false ||
          typeof state.blockTimestamp !== 'bigint' || state.blockTimestamp >= state.expiry) return denied();
      const bytes = store.bytes(d.id);
      if (hash(bytes) !== expected.datasetHash || now() >= expected.expiry || !sessionValid()) return denied();

      // PBI-05 must release only these verified bytes, synchronously, without another await.
      return { d, bytes, b: expected };
    };
  };
}
