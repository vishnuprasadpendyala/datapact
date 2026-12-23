# AM03 — Article 36 technical assessment worksheet

Reference: Regulation (EU) 2023/2854, Article 36(1)(a)–(e), adopted text: https://eur-lex.europa.eu/eli/reg/2023/2854/oj . This is a technical mapping to the proposal and tutor feedback, not a legal applicability or conformity assessment. Recheck applicable legal text for the final report. Observed technical evidence and provisional ratings are recorded below, with residual limitations retained.

| Requirement (paraphrased) | Contract function(s) and supporting system | Candidate tests/evidence | Design limitations | Observed outcome/rating |
|---|---|---|---|---|
| (a) Robustness and access control | constructor, onlySender, createAgreement, acceptAgreement, revokeAgreement | Role, invalid parameter, duplicate and state transition tests; negative API tests | Limited two-wallet model; no independent formal verification or proof of resistance to all attacks | Partially demonstrated - 12 Solidity tests and 41 backend tests passed, including invalid parameters, duplicate agreements, prohibited transitions, tampering and fail-closed permission scenarios. |
| (b) Safe termination and interruption | revokeAgreement, isAccessActive, acceptAgreement expiry/revocation checks; backend permission checks | Expiry boundary, revoked access, withdrawal before on-chain revocation | Per-agreement termination; no global pause/reset, key recovery or rollback of disclosed data | Partially demonstrated - exact-boundary local expiry, institutional withdrawal and confirmed Sepolia revocation denied future requests. PBI-08 recorded HTTP 403 after revocation; previously disclosed copies remained unaffected. |
| (c) Historical archiving and continuity | AgreementCreated/Accepted/Revoked, getAgreement; PBI-07 source, ABI and deployment evidence | Inspect historical records after revocation; preserve reviewed source, ABI, receipts | No complete archival service, guaranteed testnet retention or audit of every off-chain operation | Partially demonstrated - Sepolia lifecycle transactions independently verified; source code, ABI and deployment metadata archived. PBI-08 confirmed persistence after controlled database modification and simulated off-chain erasure. |
| (d) Control over contract access | onlySender, receiver checks, immutable wallet roles | Unauthorized creation/acceptance/revocation tests | Public reads cannot be restricted; deployment authority and key custody remain trust assumptions | Partially demonstrated - sender-only creation and revocation, receiver-only acceptance and negative backend role tests passed. Public reads, institutional trust and key custody limitations remain. |
| (e) Consistency with agreement terms | createAgreement stores fingerprints/expiry, acceptAgreement checks fingerprint, isAccessActive; canonical backend binding verification | Mismatched terms, expiry, receiver, dataset and approval tests | Hash comparison does not interpret legal terms or enforce purpose, redistribution or copying | Partially demonstrated - fingerprint mismatch, expiry and dataset binding tests passed. Sepolia commitments matched original authorised artefacts; modified terms produced a different fingerprint. Legal terms and purpose restrictions are not automatically interpreted or enforced. |

After executing tests, classify each property as demonstrated, partially demonstrated or not demonstrated, citing test names, results, transaction evidence and residual limitations. Even a demonstrated narrow property does not establish Article 36 conformity or GDPR compliance.

## Final assessment — 21 December 2026

Application baseline: 0dae6d5.

Evidence is recorded in PBI-06, PBI-07 and the PBI-08 evaluation
evidence worksheet.

Narrow technical properties were demonstrated experimentally, but
all five broader requirements are rated partially demonstrated
because of the remaining architectural and operational limitations.

A formal conformity assessment was not conducted.
No Article 36 conformity or GDPR compliance claim is made.

## Legislative context — 23 December 2026

Council document ST 14756/26, dated 22 October 2026, p. 82,
proposes removing Article 36 as part of the Digital Omnibus.
A negotiating mandate is not enacted legislation. Retain the five
technical assessment ratings above and recheck the final legal text
before submission. This is a technical comparison, not a conformity
assessment.

Source: https://data.consilium.europa.eu/doc/document/ST-14756-2026-INIT/en/pdf
