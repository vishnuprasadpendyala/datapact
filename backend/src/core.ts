import {createHash,randomBytes} from 'node:crypto';
export const hash=(s:string|Buffer)=>'0x'+createHash('sha256').update(s).digest('hex');
export const token=()=>randomBytes(32).toString('hex');
