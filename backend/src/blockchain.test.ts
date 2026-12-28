import { afterEach, describe, expect, test, vi } from 'vitest';
import { Interface } from 'ethers';
import { AgreementAbsentError, createChainReader } from './blockchain.js';
import { hash } from './core.js';

const roles = {
  sender: '0x' + '11'.repeat(20),
  receiver: '0x' + '22'.repeat(20),
  contract: '0x' + '33'.repeat(20),
  chainId: 31337,
};
const id = hash('test agreement');
const code = '0x6000';
const block = { number: '0x10', hash: hash('block'), timestamp: '0x64' };
const abi = new Interface([
  'error AgreementNotFound()',
  'function sender() view returns (address)',
  'function receiver() view returns (address)',
  'function getAgreement(bytes32 agreementId) view returns (tuple(address receiver, bytes32 datasetHash, bytes32 termsHash, uint256 expiry, bool accepted, bool revoked))',
]);
const agreement = [roles.receiver, hash('dataset'), hash('terms'), 200n, true, false];

type Fault =
  | 'none'
  | 'chain'
  | 'code'
  | 'role'
  | 'block'
  | 'rpc-id'
  | 'rpc-error'
  | 'http'
  | 'transport'
  | 'absent'
  | 'absent-bad-code';
/** Exercise the real chain reader's JSON-RPC protocol using deterministic mocked transport. */
function fixture(fault: Fault = 'none') {
  const calls: { method: string; params: any[] }[] = [];
  let blocks = 0,
    inFlight = 0,
    peak = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init: RequestInit) => {
      const request = JSON.parse(String(init.body));
      const { method, params } = request;
      calls.push({ method, params });
      inFlight++;
      peak = Math.max(peak, inFlight);
      await Promise.resolve(); // lets concurrent starts overlap deterministically
      inFlight--;
      if (fault === 'transport') throw Error('unavailable');
      let result: unknown;
      switch (method) {
        case 'eth_chainId':
          result = fault === 'chain' ? '0x1' : '0x7a69';
          break;
        case 'eth_getBlockByNumber':
          blocks++;
          result =
            fault === 'block' && blocks === 2 ? { ...block, hash: hash('replacement') } : block;
          break;
        case 'eth_getCode':
          result = fault === 'code' || fault === 'absent-bad-code' ? '0x6001' : code;
          break;
        case 'eth_call': {
          expect(params[0].to).toBe(roles.contract);
          expect(params[1]).toBe(block.number);
          const decoded = abi.parseTransaction({ data: params[0].data });
          if (!decoded) throw Error('Unexpected call');
          if (decoded.name === 'sender')
            result = abi.encodeFunctionResult('sender', [
              fault === 'role' ? roles.receiver : roles.sender,
            ]);
          else if (decoded.name === 'receiver')
            result = abi.encodeFunctionResult('receiver', [roles.receiver]);
          else {
            expect(decoded.name).toBe('getAgreement');
            expect(decoded.args[0]).toBe(id);
            if (fault === 'absent' || fault === 'absent-bad-code') {
              return new Response(
                JSON.stringify({
                  jsonrpc: '2.0',
                  id: request.id,
                  error: { code: 3, data: abi.getError('AgreementNotFound')!.selector },
                })
              );
            }
            result = abi.encodeFunctionResult('getAgreement', [agreement]);
          }
          break;
        }
        default:
          throw Error('Unexpected RPC method');
      }
      return new Response(
        JSON.stringify({
          jsonrpc: '2.0',
          id: fault === 'rpc-id' ? -1 : request.id,
          ...(fault === 'rpc-error' ? { error: { code: -32000 } } : { result }),
        }),
        { status: fault === 'http' ? 503 : 200 }
      );
    })
  );
  return {
    reader: createChainReader(roles, 'http://127.0.0.1:8545', hash(code)),
    calls,
    peak: () => peak,
  };
}
afterEach(() => vi.unstubAllGlobals());

describe('PBI-06 real RPC reader with mocked transport', () => {
  test('pins code, roles and agreement to a single block and rechecks the header', async () => {
    const { reader, calls, peak } = fixture();
    try {
      const state = await reader.readAgreement(id, new AbortController().signal);
      expect(state).toEqual({
        receiver: roles.receiver,
        datasetHash: agreement[1],
        termsHash: agreement[2],
        expiry: 200n,
        accepted: true,
        revoked: false,
        blockTimestamp: 100n,
      });
      expect(calls.map((c) => c.method)).toEqual([
        'eth_chainId',
        'eth_getBlockByNumber',
        'eth_getCode',
        'eth_call',
        'eth_call',
        'eth_call',
        'eth_getBlockByNumber',
      ]);
      expect(peak()).toBe(4);
      expect(calls[2].params).toEqual([roles.contract, block.number]);
      expect(calls[6].params).toEqual([block.number, false]);
    } finally {
      reader.close();
    }
  });
  test.each([
    'chain',
    'code',
    'role',
    'block',
    'rpc-id',
    'rpc-error',
    'http',
    'transport',
  ] as const)('rejects %s faults', async (fault) => {
    const { reader } = fixture(fault);
    try {
      await expect(reader.readAgreement(id, new AbortController().signal)).rejects.toThrow();
    } finally {
      reader.close();
    }
  });
  test('treats a missing agreement as absent only after verifying the deployment and block', async () => {
    const { reader, calls } = fixture('absent');
    try {
      await expect(reader.readAgreement(id, new AbortController().signal)).rejects.toBeInstanceOf(
        AgreementAbsentError
      );
      expect(calls.at(-1)?.params).toEqual([block.number, false]);
    } finally {
      reader.close();
    }
    const invalid = fixture('absent-bad-code');
    try {
      await expect(invalid.reader.readAgreement(id, new AbortController().signal)).rejects.toThrow(
        'Wrong deployment'
      );
    } finally {
      invalid.reader.close();
    }
  });

  test('rejects invalid deployment configuration without calling RPC', async () => {
    const { reader, calls } = fixture();
    const invalid = createChainReader(roles, 'http://127.0.0.1:8545', '');
    try {
      await expect(invalid.readAgreement(id, new AbortController().signal)).rejects.toThrow();
      expect(calls).toHaveLength(0);
    } finally {
      invalid.close();
      reader.close();
    }
  });
});
