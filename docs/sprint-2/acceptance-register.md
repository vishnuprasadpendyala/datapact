# Acceptance test register — traceability worksheet

## Historical original-definition worksheet (superseded for working traceability)

The table below is retained as historical evidence of the missing original
identifier definitions. Use the reconstructed working scenarios later in
this document for current testing. Superseded does not mean that the
missing original definitions have been recovered or verified.

Primary test classifications come from approved issue #6. Identified scenarios come only from explicit A identifiers in the audited tests; they are not necessarily full original specifications. A13 and A22 also require testnet evidence under issue #7. The proposal's ten functional descriptions appear on pages 17–18; its numbered mapping is not explicitly provided. Do not invent missing specifications or claim full coverage. Verified results are recorded where identifiable. Remaining criteria require reconciliation with the original acceptance register.

| ID | Primary classification | Available trace | Actual/evidence |
|---|---|---|---|
| A01 | Security | Original definition not supplied; reconcile | Pending |
| A02 | Security | Existing contract test: non-sender creation denied | PASS - contract test rejects non-sender creation. |
| A03 | Functional | Original definition not supplied; reconcile | Pending |
| A04 | Functional | Original definition not supplied; reconcile | Pending |
| A05 | Security | Original definition not supplied; reconcile | Pending |
| A06 | Security | Original definition not supplied; reconcile | Pending |
| A07 | Functional | Original definition not supplied; reconcile | Pending |
| A08 | Security | Original definition not supplied; reconcile | Pending |
| A09 | Integration | Original definition not supplied; reconcile | Pending |
| A10 | Integration | Original definition not supplied; reconcile | Pending |
| A11 | Security | Existing contract test: mismatched terms fingerprint denied | PASS - contract test rejects mismatched terms fingerprint. |
| A12 | Integration | Original definition not supplied; reconcile | Pending |
| A13 | Integration | Original definition not supplied; reconcile | Pending |
| A14 | Integration | Original definition not supplied; reconcile | Pending |
| A15 | Integration | Original definition not supplied; reconcile | Pending |
| A16 | Integration | Original definition not supplied; reconcile | Pending |
| A17 | Functional | Original definition not supplied; reconcile | Pending |
| A18 | Integration | Original definition not supplied; reconcile | Pending |
| A19 | Security | Original definition not supplied; reconcile | Pending |
| A20 | Integration | Existing contract tests: exact expiry boundary | PASS - contract tests and controlled local blockchain expiry at timestamp 1797675385. |
| A21 | Integration | Existing contract tests: sender-only revocation; no acceptance after revocation | PASS - contract tests and confirmed manual revocation followed by backend denial. |
| A22 | Integration | Original definition not supplied; reconcile | Pending |
| A23 | Integration | Original definition not supplied; reconcile | Pending |

## Backlog-level traceability - 23 December 2026

The original project proposal, pages 17-18, defines ten
functional requirements. GitHub issues provide the approved
acceptance criteria and associated acceptance test groups.

| Backlog | Requirements | Acceptance references | Recorded evidence |
|---|---|---|---|
| PBI-02 | F01-F03 | A01-A06 | Authentication, replay protection, storage and catalogue tests passed. |
| PBI-03 | F04-F05 | A07-A10 | Governance, application validation and approval tests passed. |
| PBI-04 | F06, F07, F09 | A02, A09-A16, A20-A21 | Contract, permission, integrity and termination tests passed. |
| PBI-05 | F07-F10 | A10, A12-A21, A23 | Protected viewer, pagination, direct API denial and release logging verified. |
| PBI-07 | F06, F09, F10 | A13, A22 | Sepolia deployment and agreement lifecycle verified. |

### Regression verification

- Backend: 41 tests passed.
- Smart contracts: 12 tests passed.
- Frontend session logic: 3 tests passed.
- Total: 56 tests passed.
- Application build and blockchain TypeScript checks passed.
- Functional feature-freeze baseline: 2d9cc06.

### Traceability assessment

All 23 acceptance identifiers are associated with approved
backlog items. Individual original definitions remain unavailable
except for the identifiable scenarios recorded above.

Backlog-level evidence does not establish one-to-one acceptance
test coverage. Individual acceptance-test traceability remains a documented limitation.

## Reconstructed working scenarios — 23 December 2026

The following are proposed traceability scenarios reconstructed from
the approved backlog groups, proposal functional descriptions and
named tests. They do not replace the missing original definitions.
A02, A11, A20 and A21 retain the identifiable original traces above.
The other rows have no verified original one-to-one definition.
The PRF-04 console outputs on 23 December 2026 reported 55 backend,
12 Solidity and 12 frontend tests passing (79 total). The named tests
below are present in that baseline; the local results column records
that automated evidence only. Final revision testing remains pending.

| ID | Reconstructed scenario or retained trace | Named test / manual evidence | PRF-04 automated result |
|---|---|---|---|
| A01 | Deny unrecognised wallet | authentication.test.ts: unauthorised wallet is rejected | PASS (named local test(s)) |
| A02 | Deny non-sender creation (retained) | Contract: A02: rejects agreement creation by non-sender wallets | PASS (named local test(s)) |
| A03 | Sender registers research datasets | authentication.test.ts: sender can authenticate and register datasets | PASS (named local test(s)) |
| A04 | Receiver authenticates and sees catalogue | authentication.test.ts: receiver can authenticate but cannot register datasets | PASS (named local test(s)) |
| A05 | Prevent challenge replay | authentication.test.ts: authentication challenge cannot be replayed | PASS (named local test(s)) |
| A06 | Deny registration by receiver | authentication.test.ts: receiver can authenticate but cannot register datasets | PASS (named local test(s)) |
| A07 | Valid access request persists | governance.test.ts: valid receiver application persists with pending status | PASS (named local test(s)) |
| A08 | Restrict institutional review to sender | governance.test.ts: sender cannot apply and receiver cannot review or retrieve review history | PASS (named local test(s)) |
| A09 | Approved request bound to exact terms and deployment | governance.test.ts: approval binds the exact dataset, terms, receiver, expiry and deployment configuration | PASS (named local test(s)) |
| A10 | Effective permission allows matching approval and state | permission.test.ts: allows matching approved and accepted agreement, with one-use verified bytes | PASS (named local test(s)) |
| A11 | Reject mismatched terms hash (retained) | Contract: A11: rejects a mismatched terms fingerprint | PASS (named local test(s)) |
| A12 | Reject unaccepted, revoked or mismatched state | permission.test.ts: denies unaccepted, revoked, mismatched and expired on-chain agreements | PASS (named local test(s)) |
| A13 | Verify intended Sepolia deployment | PBI-07 historical deployment/source record; final deployment verification pending | Final Sepolia validation pending |
| A14 | Reject tampered approval | permission.test.ts: denies tampered terms or binding before RPC | PASS (named local test(s)) |
| A15 | Fail closed on RPC failure | permission.test.ts: fails closed on RPC errors and deadline expiry | PASS (named local test(s)) |
| A16 | Return bounded verified page | dataset-viewer.test.ts: bounds each page, repeats RPC and records release metadata only | PASS (named local test(s)) |
| A17 | View and paginate registered data | dataset-viewer.test.ts: bounds each page, repeats RPC and records release metadata only | PASS (named local test(s)) |
| A18 | Record and inspect authorised disclosure | dataset-viewer.test.ts: admin reports show actual page-release metadata without returning dataset rows | PASS (named local test(s)) |
| A19 | Deny direct and cross-dataset requests | dataset-viewer.test.ts: direct requests cannot bypass authentication, role or dataset binding | PASS (named local test(s)) |
| A20 | Exact expiry boundary (retained) | Contract: A20: accepted agreement becomes inactive exactly at expiry | PASS (named local test(s)) |
| A21 | Sender revokes and access terminates (retained) | Contract: A21: restricts revocation to the sender and terminates on-chain access; dataset-viewer.test.ts: rejects invalid pagination and refuses expired, revoked or withdrawn access | PASS (named local test(s)) |
| A22 | Independently inspect Sepolia lifecycle events | PBI-07 historical lifecycle record and new salted lifecycle pending | Final Sepolia validation pending |
| A23 | Evidence retained without exposing data rows | dataset-viewer.test.ts: admin reports show actual page-release metadata without returning dataset rows | PASS (named local test(s)) |

This is a candidate mapping, not a claim that the original A-series
has been recovered or fully passed. Record final executed outcomes
against these explicitly reconstructed scenarios separately.


Final revision: pending. Record the final build and executed test results,
new salted Sepolia agreement lifecycle and manual observations in the final
review evidence record. Do not copy previous results forward as new measurements.
