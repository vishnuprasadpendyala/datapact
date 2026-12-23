# PBI-08 — Product evaluation and evidence collection

## Research question and experiment design

The proposal asks whether smart contracts can automate data access and provide evidence of agreed access terms. Evaluate the hybrid system, not a fully decentralised data repository. The institutional backend still holds datasets, creates approvals, decides actual API access, writes release logs and can bypass its own application if its operator is malicious. Sepolia records selected agreement lifecycle actions and commitments; independent verification tests those actions and integrity against legitimately available artefacts, not truth of the approval, data use, the legal validity of consent, or sender honesty.

Complete PBI-06 and PBI-07 first. Use the same reviewed application revision, verified testnet deployment and entirely synthetic private fixtures. Record date, machine, Node/npm version, deployment, network, registry, RPC provider (name only), dataset size/row count, operation, test commands, trial count and raw evidence references. Do not reuse the experimental version's historical results. Keep evidence outside Git until sanitised.

## Experiment 1 — access timing and termination (AM02)

While a synthetic agreement is valid and accepted on Sepolia, record repeated page requests through the real backend. Sign in as the receiver through the app; for the optional local measurement utility only, obtain the short-lived bearer session from your own browser's local Network panel. Never paste the token into chat, terminal history, reports, or Git. Keep it local and revoke it by signing out. Use an isolated experiment session; the script requests data and creates release records. Use the following secure prompt from backend/ (root `Set-Location backend`):

```powershell
$secret = Read-Host 'Short-lived local receiver session token (without Bearer prefix)' -AsSecureString
$env:DATAPACT_EVAL_TOKEN = [System.Net.NetworkCredential]::new('', $secret).Password
Remove-Variable secret
node scripts/measure-access.mjs energy $agreementId 0 20
Remove-Item Env:DATAPACT_EVAL_TOKEN
```

Choose the correct dataset ID. Retain the output securely, including failed samples. The script captures sequential full HTTP response timings, nearest-rank median and p95 for successful bounded/no-store responses, counts and synthetic page fingerprints, not rows. It does not claim comparison with a pure Web2 implementation. Repeat in representative conditions (e.g. localhost blockchain versus Sepolia with separately approved agreements and same synthetic page size, if feasible). Compare distributions descriptively; do not generalise from a small sample. Record variability, RPC delays, timing scope, no excluded warmup, sample count and errors. A manual browser Network panel measurement is an acceptable alternative if tokens cannot safely be handled. Retain a small synthetic example of disclosed rows, then revoke/expire/withdraw and record that subsequent requests are denied while the prior copy is unchanged. Read-only and no-store do not prevent screenshots or copying. No purpose enforcement or data recall is claimed.

## Experiment 2 — independent records and gas (AM01)

Use the successful Sepolia lifecycle evidence from PBI-07. The lifecycle collector records gas used, effective gas price and fee in testnet wei per actual transaction. Report create, accept and revoke separately; distinguish measured gas units from fees and hypothetical mainnet costs. Do not claim average or cost distribution from one operation. For additional samples create new synthetic agreements with unique IDs; never send transactions on mainnet. An auditor independent of the sender application opens the explorer, checks contract code, lifecycle events, participants and transaction order, then recomputes legitimately supplied off-chain fingerprints. Compare with a sender-controlled log (editable by its operator), signed records (authentication/integrity but possible omission or key misuse), and externally anchored or independently witnessed audit logs (can provide integrity/order without a blockchain, depending on trust model). Compare trust, tamper evidence, availability, cost, privacy, audit independence and operational complexity. Apply Wüst & Gervais (2018), cited in the proposal: assess the multiple-writer and untrusted-party assumptions rather than assuming a blockchain is necessary.

## Experiment 3 — database modification and simulated off-chain erasure (AM01, AM04)

Stop the local application to avoid concurrent state changes. Use ONLY a dedicated synthetic evaluation store under backend/storage/private (not a production or personal database). Use the same already revoked agreement from PBI-07. Keep a separate backup of your original store; do not delete it. From backend/ set the process-only Sepolia RPC secret using the secure prompt described in PBI-07, and public variables `$agreementId`, `$registry`, `$sender`, `$receiver`. Set `$db` to the actual dedicated synthetic datapact.sqlite path under storage/private.

```powershell
node scripts/synthetic-erasure-experiment.mjs $db $agreementId $registry $sender $receiver --synthetic-only
Remove-Item Env:SEPOLIA_RPC_URL -ErrorAction SilentlyContinue
```

The script opens the source read-only, checks the exact terms commitment and creates a disposable SQLite backup. It modifies the terms in that copy, compares the new SHA-256 fingerprint with the original on-chain commitment, then deletes the target agreement and related review/release rows from that copy and checks the public on-chain state again. It reports counts and fingerprints, not readable terms or rows. It deletes the disposable copy afterwards (ordinary filesystem deletion, not secure erasure). It sends no transaction and does not change the original source or remove the dataset. Record the results, inspect original explorer transaction records independently, and distinguish logical deletion from physical erasure, backups, logs, recipient copies and wallet/address/fingerprint linkability. A data subject request needs separate legal and operational assessment; the experiment does not establish GDPR compliance or complete erasure.

## Experiment 4 — Article 36 technical properties (AM03)

Populate the PBI-06 `article-36.md` assessment matrix with actual executed test names, expected vs actual, revision and PBI-07 evidence. Rate each property demonstrated, partially demonstrated or not demonstrated. Per-agreement revocation is not a global pause, and historical event persistence is not proof of a complete archive. No formal regulatory conformity or GDPR compliance claim. Preserve source/ABI and explain limits. Use adopted Article 36(1)(a)–(e) text as the proposal's assessment basis; review legal developments before the final report.

## Experiment 5 — exploratory feedback and feature freeze

If consenting participants are available, use synthetic accounts and a short task script: find dataset, request, review/approve, verify/accept, read pages, revoke and explain what the record proves. Ask what was confusing and whether independent verification and read-only limitations were understood. Collect anonymised observations only, no wallet links or personal details. If no participants are available, record not performed; do not invent feedback. Discuss quantum-related risks qualitatively: future cryptographically relevant quantum computers could threaten current signature schemes; hashes have different security properties. Describe possible migration to post-quantum signatures/hybrid schemes and the difficulty of immutable legacy records, without claiming current post-quantum protection or implementing an alternative architecture. Review feature scope, known risks, test outcomes and evidence; fix security-critical defects, then record final revision and feature freeze. Complete PBI-08 only when required actual evidence is recorded. Sprint 3 produces the final report and presentation.

References: original project proposal, pp. 3–4, 10–12 and 17–18; approved issue #8 and tutor AM01–AM04; Wüst & Gervais, *Do you Need a Blockchain?*, DOI 10.1109/CVCBT.2018.00011. These are evaluation procedures; no experimental outcomes are prefilled.
