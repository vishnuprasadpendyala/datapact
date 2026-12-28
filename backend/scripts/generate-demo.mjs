import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { randomInt } from 'node:crypto';
// Generate locally held synthetic samples, never real data. Do not overwrite any prior experiment.
const parent = resolve('storage/private/demo-fixtures');
mkdirSync(parent, { recursive: true });
const dir = mkdtempSync(join(parent, 'run-'));
for (const [index, id] of ['climate', 'energy', 'mobility'].entries()) {
  const rows = Array.from(
    { length: 45 },
    (_, n) => `synthetic-${String(n + 1).padStart(2, '0')},${randomInt(100, 999) + index * 1000}`
  );
  writeFileSync(join(dir, id + '.csv'), 'sample,value\n' + rows.join('\n') + '\n', {
    flag: 'wx',
    mode: 0o600,
  });
}
console.log(
  'Set FIXTURE_DIR to ' + dir + ' and STORAGE_DIR to a NEW directory under backend/storage/private.'
);
