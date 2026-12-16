import { openSync, fstatSync, readSync, closeSync } from 'node:fs';

export const MAX_DATASET_BYTES = 65536;
/**
 * Reads a bounded regular file from an institution-controlled path.
 * Never allocates according to an unchecked file size.
 * @param path - Trusted repository file path.
 * @returns The exact bytes read, subject to the configured size limit.
 * @remarks Path selection and filesystem permissions remain repository responsibilities.
 */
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
  } finally {
    closeSync(fd);
  }
}
