import { openSync, fstatSync, readSync, closeSync } from 'node:fs';

export const MAX_DATASET_BYTES = 65536;
/** Read a bounded regular file snapshot. Never allocate according to an unchecked file size. */
export function readBoundedFile(path: string): Buffer {
  const fd = openSync(path, 'r');
  try {
    const info = fstatSync(fd);
    if (!info.isFile() || info.size > MAX_DATASET_BYTES) throw Error('Invalid dataset file');
    const buffer = Buffer.alloc(MAX_DATASET_BYTES + 1);
    let size = 0;
    while (size < buffer.length) {
      const count = readSync(fd, buffer, size, buffer.length - size, null);
      if (count === 0) break;
      size += count;
    }
    if (size > MAX_DATASET_BYTES) throw Error('Dataset exceeds size limit');
    return buffer.subarray(0, size);
  } finally { closeSync(fd); }
}
