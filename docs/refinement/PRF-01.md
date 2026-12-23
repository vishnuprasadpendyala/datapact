# PRF-01 — Real research dataset support

Baseline: Sprint 2 merge c131849. This is a product refinement requested during review. It does not update the existing smart contract, deployment, stored agreements or historical evidence. The synthetic version `1` and its original commitment serialization remain unchanged. Public demonstration snapshots use version `public-1` in a separate store; hashes, not the version label alone, identify the exact bytes.

## Data selections and provenance

The three World Development Indicators are aggregated national observations, not individual records:

| Category | Indicator | Source provider | Licence (indicator pages) |
|---|---|---|---|
| Climate | [CO2 emissions excluding land use, per capita](https://data.worldbank.org/indicator/EN.GHG.CO2.PC.CE.AR5) | EDGAR, European Commission JRC; IEA | CC BY 4.0 |
| Energy | [Access to electricity (% of population)](https://data.worldbank.org/indicator/EG.ELC.ACCS.ZS) | World Bank SDG 7.1.1 | CC BY 4.0 |
| Mobility | [Air transport passengers carried](https://data.worldbank.org/indicator/IS.AIR.PSGR) | ICAO | CC BY 4.0 |

See the [World Bank dataset terms](https://data.worldbank.org/summary-terms-of-use), including attribution, indication of changes and any source-specific conditions. Recheck indicator metadata at import time. Do not imply endorsement. The original source remains public; platform revocation does not restrict lawful access to the original source or recall data. Public agreements acknowledge the underlying licence. These datasets are selected subsets (10 countries, 2010–2023) rather than the complete WDI.

## Import and configure (PowerShell, from repository root)

Stop the existing backend. Do not overwrite any original fixture, database, or evidence directory. Keep the existing backend/.env with the reviewed Sepolia settings, back it up privately. Run:

```powershell
Set-Location backend
npx --no-install tsx scripts/import-world-bank.ts
```

The script fetches the three source snapshots, rejects unexpected schemas, missing responses or invalid observations, omits null observations and sorts rows. It reports the new fixture path, row counts, source hashes and normalized CSV hashes. The manifest and raw source JSON stay private. No real data is prefilled or bundled. A failed import must not be used; repeat the import to a new directory.

In the same terminal, use process-scoped variables (replace the fixture path with the exact emitted path). Keep `RPC_URL` and existing deployment credentials private:

```powershell
$env:DATASET_MODE = 'public'
$env:FIXTURE_DIR = 'storage/private/public-fixtures/run-REPLACE'
$env:STORAGE_DIR = 'storage/private/public-store-' + (Get-Date -Format yyyyMMdd-HHmmss)
Set-Location ..
npm run dev:api
```

Start the frontend in a second terminal. Register each prepared file as sender, apply/approve/create/accept with a fresh agreement ID, verify the metadata and protected rows, revoke and verify denial. The public data parser only accepts the three defined numeric schemas and bounded files (64 KiB, at most 20 rows per response); this is not arbitrary CSV upload support. It does not verify the truth of source data. The manifest and raw exports permit manual provenance verification; the operator remains responsible for source selection. A development fixture of public shape is not proof of real provenance.

## Verification

Run `npm run build`, `npm test`, `npm run test -w blockchain`, `npx --no-install vitest run frontend/src/session.test.ts`, and `npx --no-install tsc --noEmit -p blockchain/tsconfig.json` before any public-data lifecycle. The viewer integration scenarios use fabricated values for both schemas and a simulated chain. Tests check bounded pages, repeated chain reads, denial cases and tampering; live imports/real Sepolia lifecycle require separate evidence. Prior 56-test result is not proof of the new code passing. No new dependencies are introduced.

## Rollback

Stop the backend and remove the three process variables (`DATASET_MODE`, `FIXTURE_DIR`, `STORAGE_DIR`), or restore the original process configuration. Do not delete either store. Previous synthetic records and agreement terms remain unchanged. No schema migration or new blockchain deployment is required. The existing public data path cannot use the original synthetic store.

## Actual verification — 23 December 2026

- Imported three World Bank datasets containing 392 observations.
- Climate: 140 rows; Energy: 140 rows; Mobility: 112 rows.
- Source attribution, licence information and fingerprints displayed.
- Import utility uses curl following the Node HTTP timeout.
- Fractional mobility observations retained without integer rounding.
- Application build passed.
- Regression tests: 48 backend, 12 Solidity and 3 frontend passed.
- Real energy dataset access and pagination verified on Sepolia.
- Two pages of 20 rows displayed at offsets 0 and 20.
- Revocation transaction confirmed.
- Subsequent protected access denied.
- Original Sprint 2 evidence and synthetic stores preserved.
- Existing smart contract and architecture unchanged.
