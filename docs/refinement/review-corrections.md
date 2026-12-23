# Technical review corrections — 23 December 2026

Baseline: 831475084be75fb8898cff25ce0383caa8151577 (PRF-02, 67 tests
reported passing by the developer). This is a proposed corrective patch;
the revised build, regression suite and local/Sepolia manual checks are
pending. The original proposal and the historical Sprint 2 evidence remain
unchanged in meaning.

| Review finding | Correction / remaining evidence |
|---|---|
| Unsalted purpose fingerprint | Version-2 exact terms add fresh 256-bit CSPRNG salt; backend and independent browser verifier reconstruct it. Authenticated access only; never publish exact terms, logs or salt. Preserve legacy bytes; old public fingerprints cannot be made confidential. |
| Invisible evidence | Per-agreement authenticated decisions and paginated release metadata; browser reads actual registry lifecycle events, with transaction links, in bounded 2,000-block windows. No new schema or transaction-trust assumption. Scope and provider limits are visible. |
| RPC failure vs revocation | HTTP 503 on chain verification failure (including wrong deployment/deadline); HTTP 403 for negative permission decisions, including verified absence. No dataset page or grant on error. Constant server warning excludes RPC URLs and confidential values. |
| Institutional withdrawal | Prompt administrator to check and revoke any existing unrevoked on-chain agreement; no automatic transaction. |
| Sequential reads | Normal path groups 7 RPC calls into 3 stages with one block-header recheck. Tests exercise concurrency and existing security checks. Actual performance change remains to be measured. |
| Reproducibility | README setup, public source import reference, explicit Ignition inputs, expected code hash and 45-row synthetic demo generation. Architecture and user manual added. |
| Gas and timing | Historical measurements retained, corrected interpretation and split sample averages; confirm controlled comparison. |
| Acceptance traceability | Candidate scenario table reconstructed on this date; original identifiers were not recovered. Final executed results pending. |

## Proposal correction notes for the report

- Pages 4 and 11: do not call hashes inherently anonymous/non-personal.
  Explain reduced exposure through off-chain records and confidential
  salted commitments. Wallet identifiers and fingerprints may remain
  linkable. Salting does not prove erasure or compliance. EDPB Guidelines
  02/2025, paragraph 52: https://www.edpb.europa.eu/documents/guideline/guidelines-022025-on-processing-of-personal-data-through-blockchain_en
- Page 11: describe the Article 36 technical mapping as partial; Council
  ST 14756/26 (22 October 2026, p. 82) proposes its removal. Do not equate
  the draft with adopted law. See docs/sprint-2/article-36.md.
- Explain the rationale for independent lifecycle verification, with
  signed or witnessed logs as credible alternatives. No assertion that
  blockchain is uniquely necessary or that every log is immutable.
- Pages 5, 7, 8, 10: use the actual diagrams in docs/architecture.md.
  The sender creates/revokes, receiver accepts, backend handles access
  requests; identifiers are bytes32; no contract status enum or
  requestAccess; React history navigation rather than React Router.
- Fill proposal/report sections 8 and 9 with the actual design decisions,
  evaluation and limitations as appropriate to the original headings.
  Remove unsupported ENISA/39.85% claims unless a verifiable relevant
  source is supplied. Do not amend the approved proposal silently.

## Validation to execute before merge

1. Build, run all backend, contract and both frontend test files and
   blockchain type-check. No dependencies or contract changes.
2. On the existing configured Sepolia deployment and public store,
   submit a NEW request and approve. Inspect the salt privately without
   exposing it. Create, accept, view first/next pages and inspect
   evidence. Compare only public transaction IDs, event references and
   fingerprints with the original explorer and off-chain artefacts.
3. Withdraw approval; verify 403 before on-chain revocation. Revoke
   explicitly; check subsequent 403 and historical event retrieval after
   refreshing the page. Verify no extra release record on denial.
4. In a separate local test run, stop the test RPC while keeping the
   authenticated app session valid; check HTTP 503 and no release. Use
   a different isolated store for local deployment. Restore the RPC.
5. Verify cross-role restrictions, legacy inspection and no confidential
   terms/salt in the event evidence or public transactions.
6. Performance: for each chain, use the same synthetic schema, row count,
   page size, offset, wallet roles and 20 sequential samples, no omitted
   warmup. Use browser Network timing or PBI-08 measure-access script
   privately. Compare first vs last 10, mean, median, p95, failure count
   and RPC topology. Changing networks changes conditions, so local
   results do not isolate a pure Web2 alternative. Do not claim the
   reviewer's simulated 1430-to-620 ms result as our measured outcome.
7. Record gas receipts for the new lifecycle and compare only after
   accounting for fork, deployment bytecode, state and delegation.
   Preserve old measured values. No further Sepolia contract deployment
   is needed.
8. Update the acceptance worksheet and review evidence with actually
   observed results, final revision and feature freeze.

No new dataset mode, contract deployment, SQLite schema change, external
service, or package dependency is introduced.
