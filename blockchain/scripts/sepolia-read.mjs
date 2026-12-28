import { Contract, FetchRequest, JsonRpcProvider, getAddress, ZeroAddress } from 'ethers';
import { createHash } from 'node:crypto';

export const SEPOLIA_CHAIN_ID = 11155111n;
export const ABI = [
  'function sender() view returns (address)',
  'function receiver() view returns (address)',
  'function getAgreement(bytes32 agreementId) view returns (tuple(address receiver, bytes32 datasetHash, bytes32 termsHash, uint256 expiry, bool accepted, bool revoked))',
  'function createAgreement(bytes32 agreementId, address receiver_, bytes32 datasetHash, bytes32 termsHash, uint256 expiry)',
  'function acceptAgreement(bytes32 agreementId, bytes32 termsHash)',
  'function revokeAgreement(bytes32 agreementId)',
  'event AgreementCreated(bytes32 indexed agreementId, address indexed receiver, bytes32 datasetHash, bytes32 termsHash, uint256 expiry)',
  'event AgreementAccepted(bytes32 indexed agreementId, address indexed receiver)',
  'event AgreementRevoked(bytes32 indexed agreementId, address indexed sender)',
];

export const sha256 = (value) => '0x' + createHash('sha256').update(value).digest('hex');
export const isHash = (value) => typeof value === 'string' && /^0x[0-9a-f]{64}$/i.test(value);
export function checkedAddress(value) {
  const address = getAddress(value);
  if (address === ZeroAddress) throw Error('Zero address');
  return address;
}

/** Read-only Sepolia connection; secrets are never included in evidence. */
export async function openSepoliaProvider() {
  const url = new URL(process.env.SEPOLIA_RPC_URL ?? '');
  if (url.protocol !== 'https:' || url.username || url.password) throw Error('HTTPS RPC required');
  const request = new FetchRequest(url.toString());
  request.timeout = 15000;
  const provider = new JsonRpcProvider(request);
  try {
    if ((await provider.getNetwork()).chainId !== SEPOLIA_CHAIN_ID) throw Error('Wrong chain');
    return provider;
  } catch (error) {
    provider.destroy();
    throw error;
  }
}

/** Check the registry at a selected block and compute the backend's exact code fingerprint. */
export async function inspectRegistry(provider, address, sender, receiver) {
  address = checkedAddress(address);
  sender = checkedAddress(sender);
  receiver = checkedAddress(receiver);
  if (sender === receiver) throw Error('Identical roles');
  const block = await provider.getBlock('latest');
  if (!block?.hash) throw Error('Missing block');
  const registry = new Contract(address, ABI, provider);
  const overrides = { blockTag: block.number };
  const [code, actualSender, actualReceiver] = await Promise.all([
    provider.getCode(address, block.number),
    registry.sender(overrides),
    registry.receiver(overrides),
  ]);
  if (
    !/^0x(?:[0-9a-f]{2})+$/i.test(code) ||
    actualSender !== sender ||
    actualReceiver !== receiver
  ) {
    throw Error('Registry code or roles differ');
  }
  if ((await provider.getBlock(block.number))?.hash !== block.hash) throw Error('Block changed');
  return {
    registry,
    chainId: Number(SEPOLIA_CHAIN_ID),
    address,
    sender,
    receiver,
    codeHash: sha256(code.toLowerCase()),
    blockNumber: block.number,
    blockHash: block.hash,
  };
}

/** Return JSON-safe state of one public agreement, not an effective permission decision. */
export async function readAgreement(registry, id, blockTag = 'latest') {
  if (!isHash(id)) throw Error('Invalid agreement identifier');
  const a = await registry.getAgreement(id, { blockTag });
  return {
    receiver: a.receiver,
    datasetHash: a.datasetHash,
    termsHash: a.termsHash,
    expiry: a.expiry.toString(),
    accepted: a.accepted,
    revoked: a.revoked,
  };
}
