import { getAddress } from 'ethers';
export type Roles = {
  sender: string;
  receiver: string;
  contract: string;
  chainId: number;
};
/**
 * Resolves and validates the configured institutional wallets and deployment.
 * @param stage - Configuration feature level; level 1 permits test wallet
 * defaults, and levels below 4 permit an unconfigured (zero) registry address.
 * @param overrides - Explicit values, primarily for isolated tests.
 * @returns Normalised wallet addresses, registry address and supported chain ID.
 * @remarks An unconfigured registry cannot be used to approve or authorise access.
 */
export function readRoles(stage: number, overrides: Partial<Roles> = {}): Roles {
  const required = (key: string, fallback?: string) => {
    const v = process.env[key] || fallback;
    if (!v) throw Error('Missing ' + key);
    return v;
  };
  const sender = getAddress(
    overrides.sender ??
      required(
        'SENDER_ADDRESS',
        stage === 1 ? '0x0000000000000000000000000000000000000001' : undefined
      )
  );
  const receiver = getAddress(
    overrides.receiver ??
      required(
        'RECEIVER_ADDRESS',
        stage === 1 ? '0x0000000000000000000000000000000000000002' : undefined
      )
  );
  const contract = getAddress(
    overrides.contract ??
      required(
        'CONTRACT_ADDRESS',
        stage < 4 ? '0x0000000000000000000000000000000000000000' : undefined
      )
  );
  const chainId = overrides.chainId ?? Number(process.env.CHAIN_ID || 31337);
  const zero = '0x0000000000000000000000000000000000000000';
  if (
    sender === receiver ||
    sender === zero ||
    receiver === zero ||
    ![31337, 11155111].includes(chainId) ||
    (stage >= 4 && contract === zero)
  )
    throw Error('Invalid role, deployment or chain configuration');
  return { sender, receiver, contract, chainId };
}
