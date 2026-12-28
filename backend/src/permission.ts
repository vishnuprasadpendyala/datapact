import { ZeroAddress } from 'ethers';
import type { Roles } from './config.js';
import type { Store } from './storage.js';
import { AgreementAbsentError, type AgreementState, type ChainReader } from './blockchain.js';
import { hash } from './core.js';
import {
  buildAgreementCommitment,
  readCommitmentSalt,
  type Binding,
} from './agreement-commitment.js';
export type { Binding } from './agreement-commitment.js';

const fingerprint = /^0x[0-9a-f]{64}$/;
export class VerificationUnavailable extends Error {
  constructor() {
    super('Blockchain verification unavailable');
  }
}
const denied = (): never => {
  throw Error('Permission denied');
};

/**
 * Prepares request-specific blockchain evidence and a single-use authorisation check.
 * @param store - Institutional repository, including approval and dataset bytes.
 * @param roles - Configured receiver and intended registry deployment.
 * @param chain - Blockchain reader; its RPC provider remains a trust boundary.
 * @param now - Clock returning Unix seconds.
 * @param deadlineMs - Maximum wait for blockchain verification, in milliseconds.
 * @returns A preparation function whose result performs the final synchronous check.
 * @remarks The decision is point-in-time evidence, not a guarantee of future access.
 */
export function createPermissionService(
  store: Store,
  roles: Roles,
  chain: ChainReader,
  now: () => number,
  deadlineMs = 5000
) {
  return async function prepare(id: string, wallet: string) {
    if (wallet !== roles.receiver || roles.contract === ZeroAddress || !fingerprint.test(id))
      return denied();
    const original = store.application(id);
    if (
      !original ||
      original.status !== 'approved' ||
      original.receiver !== roles.receiver ||
      !original.terms ||
      !original.binding ||
      !Number.isInteger(original.duration) ||
      original.duration < 1 ||
      original.duration > 30
    )
      return denied();
    const registered = store.dataset(original.dataset);
    if (!registered || !fingerprint.test(registered.digest)) return denied();

    const binding = JSON.parse(original.binding) as Binding | null;
    if (!binding || !Number.isSafeInteger(binding.expiry) || binding.expiry <= now())
      return denied();

    // Reconstruct the exact terms using the same canonical format as approval.
    const { terms, binding: expected } = buildAgreementCommitment(
      original,
      registered,
      roles,
      binding.expiry,
      readCommitmentSalt(original.terms)
    );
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
    } catch (error) {
      // Only a verified missing agreement is a negative permission decision.
      if (error instanceof AgreementAbsentError) return denied();
      // Never log provider errors, RPC URLs, wallet addresses, purposes, or salts.
      console.warn('DataPact: blockchain verification unavailable; access denied.');
      throw new VerificationUnavailable();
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
      if (
        !fresh ||
        fresh.status !== 'approved' ||
        fresh.receiver !== wallet ||
        fresh.dataset !== original.dataset ||
        fresh.purpose !== original.purpose ||
        fresh.duration !== original.duration ||
        fresh.binding !== original.binding ||
        fresh.terms !== original.terms ||
        !d ||
        d.version !== registered.version ||
        d.digest !== expected.datasetHash ||
        (requestedDataset !== undefined && requestedDataset !== d.id)
      ) {
        return denied();
      }
      if (
        state.receiver !== wallet ||
        state.datasetHash !== expected.datasetHash ||
        state.termsHash !== expected.termsHash ||
        state.expiry !== BigInt(expected.expiry) ||
        state.accepted !== true ||
        state.revoked !== false ||
        typeof state.blockTimestamp !== 'bigint' ||
        state.blockTimestamp >= state.expiry
      )
        return denied();
      const bytes = store.bytes(d.id);
      if (hash(bytes) !== expected.datasetHash || now() >= expected.expiry || !sessionValid())
        return denied();

      // The protected viewer must use these exact verified bytes without another await.
      return { d, bytes, b: expected };
    };
  };
}
