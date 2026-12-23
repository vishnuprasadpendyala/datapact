# PBI-06 — Functional, integration and security testing

## Execute and record

Run from the root with the approved lockfile and compatible Node version. Record Git revision, Node/npm version, date, environment, commands, exit codes and test counts. Store private raw evidence outside Git; commit only reviewed, sanitised summaries.

```powershell
node --version
npm --version
npm ci
npm run build
npm test
npm exec --offline -w backend -- vitest run --root ../frontend src/session.test.ts
npx --no-install tsc --noEmit -p blockchain/tsconfig.json
npm run test -w blockchain
npm audit --omit=dev
npm audit
```

The frontend test uses the existing workspace Vitest installation. It tests session logic, not browser DOM behaviour. If Windows blocks EDR, record BLOCKED; obtain passing Solidity tests in a permitted environment before declaring PBI-06 done. Do not remove the lockfile or bypass endpoint security. Review each audit finding and determine exposure and remediation; no automatic upgrade is included.

## Scenario record - observed outcomes

| Scenario | Expected | Method | Actual/evidence |
|---|---|---|---|
| Recognised and unrecognised wallets; replay and expiry | Valid challenge only; replay/outsider denied | Existing authentication tests; manual two-wallet | PASS - 7 authentication tests; manual sender and receiver login. |
| Registration and catalogue | Sender only registers; metadata only | Existing storage/governance tests | PASS - storage and governance suites; manual registration of three synthetic datasets. |
| Pending/rejected/withdrawn approval; incomplete assessment | No effective permission | Existing governance/permission tests | PASS - relevant automated suites; manual institutional withdrawal. |
| Sender only creation/revocation; receiver only acceptance | Incorrect roles denied | Existing AgreementRegistry tests | PASS - 12 contract tests and manual lifecycle transactions. |
| Invalid parameters, duplicate or illegal state transitions | Revert; no agreement state change | Existing contract tests | PASS - contract test suite. |
| Missing/tampered approval or terms; wrong deployment/role | Denied | Permission, dataset-viewer and blockchain tests | PASS - permission, viewer and blockchain test suites. |
| Tampered CSV, another or absent dataset | Denied | Permission and dataset-viewer tests | PASS - automated permission and viewer tests. |
| Valid access and multiple pages | Correct rows; each fresh authorisation; <=20 rows; no-store | Dataset-viewer tests and browser | PASS - 45 Energy rows across pages of 20, 20 and 5; backward navigation. |
| Unauthenticated direct API and download routes | Denied (401/403/404 as appropriate) | Dataset-viewer tests; direct backend, Vite and browser network checks | PASS - direct API and Vite proxy 401; legacy download 404 in automated test; three Vite filesystem requests 403. |
| Expiry at exact timestamp and revocation | No future access; no claim about historical copies | Contract, permission and viewer tests | PASS - deployed local contract expiry boundary and backend denial; manual revocation. |
| Withdrawal before chain revocation | Denied by backend | Permission/viewer tests and live workflow | PASS - Climate approval withdrawn while on-chain agreement remained accepted; backend denied access. |
| RPC unavailable, timeout, wrong chain/code, unstable header | Fail closed | Permission, blockchain and viewer tests | PASS - automated tests using simulated RPC responses; live provider behaviour not established. |
| Failed release audit insert | No data response | Dataset-viewer tests | PASS - automated viewer tests. |
| Session replacement/logout and old browser responses | Denied; stale data not installed | Authentication and frontend session tests | PASS - three frontend session logic tests; manual wallet switching; browser race behaviour not independently tested. |
| Local public transaction fields | No intentionally published readable purpose, CSV or assessment | Inspect decoded lifecycle calls and events | PASS - creation, acceptance and revocation calls and events decoded; no readable CSV, purpose or assessment observed in these transactions. |
| Previously disclosed rows after revocation | Retained copy remains unchanged | Dataset-viewer tests; retain synthetic browser output and retry | PASS - retained synthetic rows remained accessible outside the application; future requests denied. |

Mocked RPC tests execute the actual reader implementation with synthetic JSON-RPC responses; they are not evidence of live provider honesty, freshness, availability or testnet operation. PBI-07 collects testnet evidence. Manual browser tests must inspect normal access, page navigation, logout, denial clearing, expiry and direct requests. For Vite, test that private fixture paths and legacy CSV/download URLs cannot serve data. Use generated synthetic fixtures, never real datasets or credentials.

See `acceptance-register.md` and `article-36.md`. The original exact acceptance definitions were not present in the proposal or amended issue bodies; the experimental archive has a different E-series with download semantics. Do not present it as the original A-series. Reconcile all identifiers against the approved original register before marking A01–A23 complete.

## Execution results - 2026-12-18

- Environment: Windows x64, Node.js v24.19.0, npm 11.17.0.
- Integration baseline: b2fc77b.
- Backend tests: 41 passed.
- Solidity contract tests: 12 passed.
- Frontend session tests: 3 passed.
- Total automated tests: 56 passed.
- Frontend and backend builds: passed.
- Blockchain TypeScript verification: exit code 0.
- Release log: 6 successful requests, 105 cumulative rows disclosed.
- No additional successful releases after tested termination events.
- Expiry tested using controlled advancement of the local blockchain clock, not natural passage of 24 hours.
- Long-duration frontend timer correction built successfully; full-duration behaviour not independently demonstrated.
- Production-only npm audit: 0 reported vulnerabilities.
- Full npm audit: 20 reported vulnerabilities (1 low, 5 moderate, 14 high).
- Affected dependencies include diff, glob, minimatch, serialize-javascript and zod in the development toolchain.
- Reported risks include denial of service, filesystem traversal, pattern matching issues, RCE, XSS and memory exhaustion.
- No dependency upgrades applied. Residual development dependency risks remain open; the production audit is not proof of complete application security.
- Original acceptance definitions require reconciliation before claiming complete A01-A23 coverage.
- Testnet verification remains pending PBI-07.

## Dependency audit review - 2026-12-23

- Reviewed revision: 2d9cc06.
- Production dependency audit: 0 reported vulnerabilities.
- Full audit: 18 reported vulnerabilities (1 low, 3 moderate, 14 high).
- Findings affect the Mocha and Hardhat development dependency trees.
- Automatic remediation dry run proposed upgrading Mocha from 11.8.0 to 11.8.2 without reducing the vulnerability count.
- Existing lockfile retained to preserve the tested baseline.
- Compatible remediation remains outstanding before final delivery.
- No claim of complete application security is made.

## Final Sprint 2 regression verification - 2026-12-23

| Verification | Result |
|---|---|
| Frontend production build | PASS |
| Backend TypeScript build | PASS |
| Backend tests | 41/41 PASS |
| Solidity contract tests | 12/12 PASS |
| Frontend session tests | 3/3 PASS |
| Total automated tests | 56/56 PASS |
| Blockchain TypeScript verification | PASS |

All executed regression checks passed.
Original acceptance identifier reconciliation remains outstanding.
