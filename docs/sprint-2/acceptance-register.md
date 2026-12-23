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
