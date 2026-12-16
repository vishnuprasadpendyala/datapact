import { createHash, randomBytes } from 'node:crypto';
/** Computes SHA-256 over bytes or a UTF-8 string and returns 0x-prefixed hex. */
export const hash = (s: string | Buffer) => '0x' + createHash('sha256').update(s).digest('hex');
/** Generates a random 256-bit value encoded as hexadecimal. */
export const token = () => randomBytes(32).toString('hex');
