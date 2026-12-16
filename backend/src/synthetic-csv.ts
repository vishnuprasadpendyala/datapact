import { MAX_DATASET_BYTES } from './bounded-file.js';
/**
 * Validates the deliberately narrow demonstration CSV format.
 * @param bytes - Bounded CSV file contents.
 * @returns Parsed rows, excluding the header.
 * @remarks Format validation alone does not establish that the data is synthetic.
 */
export function parseSyntheticCsv(bytes: Buffer): string[][] {
  if (bytes.length > MAX_DATASET_BYTES)
    throw Error('Dataset exceeds size limit');
  const lines = bytes.toString('utf8').trimEnd().split(/\r?\n/);
  if (lines.shift() !== 'sample,value' || !lines.length)
    throw Error('Invalid synthetic CSV schema');
  const seen = new Set<string>();
  return lines.map(line => {
    const m = /^(synthetic-[0-9]{2,6}),(-?[0-9]{1,9})$/.exec(line);
    if (!m || seen.has(m[1]))
      throw Error('Invalid or duplicate synthetic row');
    seen.add(m[1]);
    return [m[1], m[2]];
  });
}
