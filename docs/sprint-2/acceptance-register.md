# Acceptance test register — traceability worksheet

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
Execute and record results against the final revision; the PRF-02
baseline passed 67 tests, but this patch requires its own test run.

| ID | Reconstructed scenario or retained trace | Named test / manual evidence |
|---|---|---|
| A01 | Deny unrecognised wallet | authentication.test.ts: unauthorised wallet is rejected |
| A02 | Deny non-sender creation (retained) | Contract: A02: rejects agreement creation by non-sender wallets |
| A03 | Sender registers research datasets | authentication.test.ts: sender can authenticate and register datasets |
| A04 | Receiver authenticates and sees catalogue | authentication.test.ts: receiver can authenticate but cannot register datasets |
| A05 | Prevent challenge replay | authentication.test.ts: authentication challenge cannot be replayed |
| A06 | Deny registration by receiver | authentication.test.ts: receiver can authenticate but cannot register datasets |
| A07 | Valid access request persists | governance.test.ts: valid receiver application persists with pending status |
| A08 | Restrict institutional review to sender | governance.test.ts: sender cannot apply and receiver cannot review or retrieve review history |
| A09 | Approved request bound to exact terms and deployment | governance.test.ts: approval binds the exact dataset, terms, receiver, expiry and deployment configuration |
| A10 | Effective permission allows matching approval and state | permission.test.ts: allows matching approved and accepted agreement, with one-use verified bytes |
| A11 | Reject mismatched terms hash (retained) | Contract: A11: rejects a mismatched terms fingerprint |
| A12 | Reject unaccepted, revoked or mismatched state | permission.test.ts: denies unaccepted, revoked, mismatched and expired on-chain agreements |
| A13 | Verify intended Sepolia deployment | PBI-07 historical deployment/source record; final deployment verification pending |
| A14 | Reject tampered approval | permission.test.ts: denies tampered terms or binding before RPC |
| A15 | Fail closed on RPC failure | permission.test.ts: fails closed on RPC errors and deadline expiry |
| A16 | Return bounded verified page | dataset-viewer.test.ts: bounds each page, repeats RPC and records release metadata only |
| A17 | View and paginate registered data | dataset-viewer.test.ts: bounds each page, repeats RPC and records release metadata only |
| A18 | Record and inspect authorised disclosure | dataset-viewer.test.ts: admin reports show actual page-release metadata without returning dataset rows |
| A19 | Deny direct and cross-dataset requests | dataset-viewer.test.ts: direct requests cannot bypass authentication, role or dataset binding |
| A20 | Exact expiry boundary (retained) | Contract: A20: accepted agreement becomes inactive exactly at expiry |
| A21 | Sender revokes and access terminates (retained) | Contract: A21: restricts revocation to the sender and terminates on-chain access; dataset-viewer.test.ts: rejects invalid pagination and refuses expired, revoked or withdrawn access |
| A22 | Independently inspect Sepolia lifecycle events | PBI-07 historical lifecycle record and new salted lifecycle pending |
| A23 | Evidence retained without exposing data rows | dataset-viewer.test.ts: admin reports show actual page-release metadata without returning dataset rows |

This is a candidate mapping, not a claim that the original A-series
has been recovered or fully passed. Record final executed outcomes
against these explicitly reconstructed scenarios separately.
