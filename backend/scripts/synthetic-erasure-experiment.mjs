import Database from 'better-sqlite3';
import { mkdtempSync, rmSync, realpathSync, chmodSync } from 'node:fs';
import { resolve, relative, isAbsolute, join, sep } from 'node:path';
import {
  openSepoliaProvider,
  inspectRegistry,
  readAgreement,
  isHash,
  sha256,
} from '../../blockchain/scripts/sepolia-read.mjs';

// Read-only on the original synthetic database and on chain. All writes are in a newly created copy.
const [sourceArg, agreementId, registry, sender, receiver, confirmation] = process.argv.slice(2);
let source, copy, provider, scratch;
try {
  if (confirmation !== '--synthetic-only' || !isHash(agreementId))
    throw Error('Explicit synthetic confirmation required');
  const privateRoot = realpathSync(resolve('storage/private'));
  const sourcePath = realpathSync(resolve(sourceArg));
  const rel = relative(privateRoot, sourcePath);
  if (
    !rel ||
    rel === '..' ||
    rel.startsWith('..' + sep) ||
    isAbsolute(rel) ||
    !sourcePath.endsWith('datapact.sqlite')
  ) {
    throw Error('Source must be a synthetic database under backend/storage/private');
  }
  source = new Database(sourcePath, { readonly: true, fileMustExist: true });
  provider = await openSepoliaProvider();
  const inspected = await inspectRegistry(provider, registry, sender, receiver);
  const before = await readAgreement(inspected.registry, agreementId, inspected.blockNumber);
  // Require a previously accepted and revoked agreement so the experiment cannot be mistaken for live termination.
  if (!before.accepted || !before.revoked)
    throw Error('Use an already revoked synthetic agreement');
  const row = source
    .prepare('SELECT id,dataset,receiver,terms,binding FROM applications WHERE id=?')
    .get(agreementId);
  if (
    !row?.terms ||
    !row.binding ||
    row.receiver !== before.receiver ||
    sha256(row.terms) !== before.termsHash
  )
    throw Error('Original commitment mismatch');
  const binding = JSON.parse(row.binding);
  if (
    binding.id !== agreementId ||
    binding.chainId !== 11155111 ||
    binding.contract !== inspected.address ||
    binding.termsHash !== before.termsHash ||
    binding.datasetHash !== before.datasetHash
  )
    throw Error('Original binding mismatch');
  scratch = mkdtempSync(join(privateRoot, 'erasure-copy-'));
  chmodSync(scratch, 0o700);
  const copyPath = join(scratch, 'datapact.sqlite');
  await source.backup(copyPath);
  copy = new Database(copyPath, { fileMustExist: true });
  copy.pragma('foreign_keys = ON');
  const current = copy.prepare('SELECT terms FROM applications WHERE id=?').get(agreementId);
  if (!current?.terms || sha256(current.terms) !== before.termsHash)
    throw Error('Copy does not match expected commitment');
  const counts = (db) => ({
    applications: db.prepare('SELECT COUNT(*) AS n FROM applications WHERE id=?').get(agreementId)
      .n,
    reviews: db.prepare('SELECT COUNT(*) AS n FROM reviews WHERE application=?').get(agreementId).n,
    releases: db.prepare('SELECT COUNT(*) AS n FROM releases WHERE agreement=?').get(agreementId).n,
  });
  const originalCounts = counts(copy);
  copy
    .prepare('UPDATE applications SET terms=? WHERE id=?')
    .run('Controlled synthetic modification', agreementId);
  const modified = copy.prepare('SELECT terms FROM applications WHERE id=?').get(agreementId);
  const modifiedFingerprint = sha256(modified.terms);
  const afterModification = await readAgreement(inspected.registry, agreementId);
  // Simulate targeted deletion of linked agreement records in the disposable copy only.
  copy.transaction(() => {
    copy.prepare('DELETE FROM releases WHERE agreement=?').run(agreementId);
    copy.prepare('DELETE FROM reviews WHERE application=?').run(agreementId);
    copy.prepare('DELETE FROM applications WHERE id=?').run(agreementId);
  })();
  const afterCounts = counts(copy);
  const afterErasure = await readAgreement(inspected.registry, agreementId);
  const stillPresent = counts(source);
  const historical = await readAgreement(inspected.registry, agreementId, inspected.blockNumber);
  const unchanged = (value) => JSON.stringify(before) === JSON.stringify(value);
  const result = {
    observedAt: new Date().toISOString(),
    chainId: inspected.chainId,
    registry: inspected.address,
    agreementId,
    originalBlock: inspected.blockNumber,
    originalBlockHash: inspected.blockHash,
    before,
    modifiedFingerprint,
    modifiedMatchesOnChain: modifiedFingerprint === before.termsHash,
    afterModification,
    afterErasure,
    historical,
    chainUnchangedAfterModification: unchanged(afterModification),
    chainUnchangedAfterErasure: unchanged(afterErasure),
    historicalStateUnchanged: unchanged(historical),
    originalCopyCounts: originalCounts,
    afterDeletionCounts: afterCounts,
    sourceCountsAfter: stillPresent,
    originalSourceCountsPreserved: JSON.stringify(originalCounts) === JSON.stringify(stillPresent),
    scope:
      'Simulated logical deletion of agreement, review and release records from a disposable SQLite copy. Dataset, wallets, backups and original store are not erased; no secure-deletion claim. No transaction sent.',
  };
  console.log(JSON.stringify(result, null, 2));
  if (
    result.modifiedMatchesOnChain ||
    !result.chainUnchangedAfterModification ||
    !result.chainUnchangedAfterErasure ||
    !result.historicalStateUnchanged ||
    !result.originalSourceCountsPreserved ||
    Object.values(afterCounts).some((n) => n !== 0)
  )
    process.exitCode = 1;
} catch {
  console.error(
    'Experiment failed. Use an isolated synthetic store, correct revoked agreement and independently verified Sepolia registry. No original data is modified by this script.'
  );
  console.error(
    'Usage: node scripts/synthetic-erasure-experiment.mjs PRIVATE_DB AGREEMENT_ID REGISTRY SENDER RECEIVER --synthetic-only'
  );
  process.exitCode = 1;
} finally {
  copy?.close();
  source?.close();
  provider?.destroy();
  if (scratch) {
    try {
      rmSync(scratch, { recursive: true, force: true });
    } catch {
      console.error(
        'Disposable synthetic copy could not be removed; inspect local erasure-copy-* directory privately.'
      );
      process.exitCode = 1;
    }
  }
}
