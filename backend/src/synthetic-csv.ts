import {MAX_DATASET_BYTES} from './bounded-file.js';
/** Validate the deliberately narrow, synthetic-only CSV shape before registration or release. */
export function parseSyntheticCsv(bytes:Buffer):string[][]{
 if(bytes.length>MAX_DATASET_BYTES)throw Error('Dataset exceeds size limit');
 const lines=bytes.toString('utf8').trimEnd().split(/\r?\n/);if(lines.shift()!=='sample,value'||!lines.length)throw Error('Invalid synthetic CSV schema');
 const seen=new Set<string>();return lines.map(line=>{const m=/^(synthetic-[0-9]{2,6}),(-?[0-9]{1,9})$/.exec(line);if(!m||seen.has(m[1]))throw Error('Invalid or duplicate synthetic row');seen.add(m[1]);return [m[1],m[2]];});
}
