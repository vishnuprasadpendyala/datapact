# Final technical review corrections and validation

## Corrections

- Access records keeps a readable minimum table width and horizontal
  scrolling within the table region. Normal cell word wrapping prevents
  date and dataset columns from becoming one character wide.
- Public pages state the research prototype scope. No claim is made that
  public data is restricted outside DataPact. The demonstration uses
  non-personal public data as a safe stand-in for restricted research data.
  Public dataset fingerprints may be reproducible. A confidential random
  salt reduces dictionary guessing of exact agreement terms; it does not
  hide public dataset fingerprints or guarantee anonymity.
- Privacy reviews lists only pending applications, filtered by the
  existing authenticated sender API before pagination. Access applications
  retains all decisions. The new fixed query option is sender-only.
- Agreements exposes relevant filters, readable commitment labels and
  context-appropriate withdrawal guidance. Expanding one agreement triggers
  a read-only blockchain state check. All transaction actions continue to
  require explicit user input and fresh verification.
- Event lookup starts near the approval time (expiry minus duration, with
  a five-minute buffer) and locates a historical block by timestamp using
  a binary search. This is a search hint, not a new trust assumption or
  proof of complete history. Earlier/later windows, latest events and known
  end blocks remain available. Lookups are limited to 2,000 blocks each.
  Historical header availability, provider limits and clock differences
  may require manual explorer inspection.
- If the Sender overview encounters HTTP 404 on the summary endpoint,
  restart the correct revision's backend. This is a diagnostic improvement,
  not proof that the previously reported runtime 404 has been resolved.

No new contract, deployment, dependency, database schema or permission
enforcement change. The original proposal and evaluation remain historical;
revise the project description and diagrams during report preparation.

## Final checks (pending)

Revision: pending. Date: pending. Record actual results, not estimates.

- [ ] Build and run complete regression suite (expected 89 tests: 56 backend,
  12 Solidity, 21 frontend).
- [ ] Verify the theme toggle, persistence, keyboard controls and both
  dashboards on desktop and phone. Confirm Access records scrolls horizontally
  only inside its table region.
- [ ] Confirm the Sender overview loads; check pending queue, approval,
  withdrawal, relevant filters, agreement expansion and manual refresh.
- [ ] Check approval-time, latest, earlier and later windows for historical
  events, including manual lookup when the provider cannot supply old headers.
- [ ] Verify the existing intended Sepolia registry (network, roles, bytecode,
  and verified explorer source) using the reviewed deployment configuration.
- [ ] With a new store or new request using only public non-personal datasets,
  register the intended dataset, authenticate as Receiver and submit a request.
- [ ] Authenticate as Sender, approve the new request (salted terms), create
  the agreement and record its ID and transaction hash.
- [ ] Authenticate as Receiver, inspect matching terms, accept, record the
  transaction hash and view bounded pages. Record the HTTP 200 and release
  metadata. Do not publish the exact terms, salt, token or credentials.
- [ ] Authenticate as Sender and revoke, record the transaction hash. Authenticate
  as Receiver and demonstrate HTTP 403, no page displayed and preserved
  prior release metadata. Previously acquired copies are not recalled.
- [ ] Independently inspect the creation, acceptance and revocation events
  and record gas used and fees if needed for final evaluation. Distinguish
  this final evidence from historical Sprint 2 measurements.
- [ ] Reconcile the final acceptance register with actual executed outcomes.
  A13/A22 are reconstructed where original definitions are unavailable.
- [ ] Review remaining dependency advisories, scope and documentation,
  then freeze and merge the final revision.

## Evidence worksheet

| Item | Actual result / reference |
|---|---|
| Final Git revision and date | Pending |
| Network and registry address | Pending |
| Verified deployment and wallet roles | Pending |
| Dataset/version and fingerprint | Pending |
| New agreement ID | Pending |
| Create transaction hash | Pending |
| Accept transaction hash | Pending |
| Successful protected access / metadata | Pending |
| Revoke transaction hash | Pending |
| Post-revocation denial / observed result | Pending |
| Independent event lookup and explorer links | Pending |
| Regression totals and build | Pending |

Keep raw private evidence outside Git until sanitised. Testnet only.
