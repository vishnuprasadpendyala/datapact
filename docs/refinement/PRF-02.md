# PRF-02 — Product interface refinement

This change responds to the tutor's feedback on the proposed frontend and presentation of research datasets. PRF-01 remains the public dataset import baseline (6c8bbbe). The contract, deployment, agreement commitment, storage schema, authentication and permission decision remain unchanged.

## Scope

- Public homepage, About, Research & insights, Help and Support.
- Receiver repository, application submission, agreement tracking and protected page viewer.
- Institutional dashboard, dataset registration, applications, privacy reviews, agreements, contract inspection and metadata-only release history.
- Sender-only read endpoints for aggregate repository totals and paginated release metadata; approved/withdrawn agreement listing through the existing role-scoped application endpoint.
- Curated external research articles (not a live research feed); source links point to the original publications.
- Actual repository totals are distinguished from blockchain state and effective permissions. Verification reads the configured registry bytecode and wallet roles at a selected block; explorer links provide source and lifecycle inspection on Sepolia.
- No new identity role, dependency, deployment, schema migration or dataset download route.

Public source copies are not made exclusive by DataPact. The institutional repository controls access through this application, and previously disclosed information cannot be recalled. Synthetic fixtures remain labelled as such when selected. Existing Sprint 2 evidence is not replaced by unexecuted tests.

## Validation checklist

- Build frontend and backend, run backend tests, contract tests and frontend session tests; type-check blockchain.
- Confirm public pages navigate without authentication and research filters open original papers.
- Authenticate with the sender wallet; verify totals, register/inspect existing datasets, review a new receiver request and inspect the configured contract.
- Authenticate with the receiver wallet; submit a request, read exact approved terms, accept the agreement, read bounded pages and confirm later pages are denied after revocation.
- Verify receiver cannot retrieve sender-only reporting; release count increases only for successful page responses.
- Confirm route navigation, sign-out, wallet change, network change and session expiry clear protected views. Wait for submitted transactions to finish before leaving their page; transaction state on the page is not persisted.
- Inspect responsive layouts and keyboard navigation.

Local build and runtime verification are pending on the user's existing installed workspace. Added automated report and filtering tests are not claimed as executed.

## Research references

- Wüst & Gervais (2018), *Do You Need a Blockchain?*, https://doi.org/10.1109/CVCBT.2018.00011
- Liu et al. (2018), *Enforceable Data Sharing Agreements Using Smart Contracts* (preprint), https://arxiv.org/abs/1804.10645
- Wilkinson et al. (2016), *The FAIR Guiding Principles for scientific data management and stewardship*, https://doi.org/10.1038/sdata.2016.18
