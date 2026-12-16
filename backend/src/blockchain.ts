import { getAddress, Interface, ZeroAddress } from 'ethers';
import type { Roles } from './config.js';
import { hash } from './core.js';

export type AgreementState = {
  receiver: string;
  datasetHash: string;
  termsHash: string;
  expiry: bigint;
  accepted: boolean;
  revoked: boolean;
  blockTimestamp: bigint;
};

export type ChainReader = {
  readAgreement(id: string, signal: AbortSignal): Promise<AgreementState>;
  close(): void;
};

const registry = new Interface([
  'function sender() view returns (address)',
  'function receiver() view returns (address)',
  'function getAgreement(bytes32 agreementId) view returns (tuple(address receiver, bytes32 datasetHash, bytes32 termsHash, uint256 expiry, bool accepted, bool revoked))',
]);

const quantity = /^0x(?:0|[1-9a-f][0-9a-f]*)$/i;
const fingerprint = /^0x[0-9a-f]{64}$/i;

function blockHeader(value: unknown) {
  if (!value || typeof value !== 'object') throw Error('Invalid block');
  const { number, hash: blockHash, timestamp } = value as Record<string, unknown>;
  if (typeof number !== 'string' || !quantity.test(number) ||
    typeof blockHash !== 'string' || !fingerprint.test(blockHash) ||
    typeof timestamp !== 'string' || !quantity.test(timestamp)) {
    throw Error('Invalid block');
  }
  return { number, hash: blockHash, timestamp: BigInt(timestamp) };
}

/**
 * Reads the intended registry at one selected block and rechecks its block header.
 * @param roles - Expected sender, receiver, chain ID and registry address.
 * @param url - Configured JSON-RPC endpoint (may contain credentials; do not log it).
 * @param codeHash - SHA-256 of the lower-case hexadecimal bytecode string, including 0x.
 * @returns Blockchain reader and shutdown operation.
 * @remarks The configured RPC remains trusted for the reported chain state. A
 * consistent block header does not prove freshness, finality or provider honesty.
 */
export function createChainReader(roles: Roles, url: string, codeHash: string): ChainReader {
  const shutdown = new AbortController();
  let sequence = 0;

  return {
    async readAgreement(id, signal) {
      if (!/^https?:\/\//i.test(url) || !fingerprint.test(codeHash) ||
        roles.contract === ZeroAddress || !fingerprint.test(id)) {
        throw Error('Invalid deployment configuration');
      }
      const combined = AbortSignal.any([signal, shutdown.signal]);
      async function rpc(method: string, params: unknown[]): Promise<unknown> {
        const requestId = ++sequence;
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id: requestId, method, params }),
          signal: combined,
          redirect: 'error',
          cache: 'no-store',
        });
        if (!response.ok) throw Error('RPC unavailable');
        const data = await response.json() as { jsonrpc?: string; id?: number; error?: unknown; result?: unknown };
        if (data.jsonrpc !== '2.0' || data.id !== requestId || data.error || data.result == null) {
          throw Error('Invalid RPC response');
        }
        return data.result;
      }

      const chainId = await rpc('eth_chainId', []);
      if (typeof chainId !== 'string' || !quantity.test(chainId) || BigInt(chainId) !== BigInt(roles.chainId)) {
        throw Error('Wrong chain');
      }
      const block = blockHeader(await rpc('eth_getBlockByNumber', ['latest', false]));
      const code = await rpc('eth_getCode', [roles.contract, block.number]);
      // SHA-256 of the lower-case RPC bytecode string, including the 0x prefix.
      if (typeof code !== 'string' || !/^0x(?:[0-9a-f]{2})+$/i.test(code) ||
        hash(code.toLowerCase()) !== codeHash.toLowerCase()) {
        throw Error('Wrong deployment');
      }
      const call = async (name: string, args: unknown[] = []) => {
        const result = await rpc('eth_call', [{
          to: roles.contract,
          data: registry.encodeFunctionData(name, args),
        }, block.number]);
        if (typeof result !== 'string') throw Error('Invalid contract response');
        return registry.decodeFunctionResult(name, result);
      };
      if (getAddress((await call('sender'))[0]) !== roles.sender ||
        getAddress((await call('receiver'))[0]) !== roles.receiver) {
        throw Error('Wrong deployment roles');
      }
      const agreement = (await call('getAgreement', [id]))[0];
      const confirmed = blockHeader(await rpc('eth_getBlockByNumber', [block.number, false]));
      if (confirmed.number !== block.number || confirmed.hash !== block.hash ||
        confirmed.timestamp !== block.timestamp) {
        throw Error('Block changed during verification');
      }
      return {
        receiver: getAddress(agreement[0]),
        datasetHash: agreement[1],
        termsHash: agreement[2],
        expiry: agreement[3],
        accepted: agreement[4],
        revoked: agreement[5],
        blockTimestamp: block.timestamp,
      };
    },
    close() { shutdown.abort(); },
  };
}
