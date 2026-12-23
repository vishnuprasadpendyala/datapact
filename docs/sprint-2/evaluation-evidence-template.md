# Sprint 2 product evaluation — evidence record

Status: principal experiments completed on 20–21 December 2026.
Final regression testing passed on 21 December 2026. Functional feature-freeze baseline: 2d9cc06 (21 December 2026).

## Context and controls

| Field | Actual |
|---|---|
| Application baseline | 0dae6d5; PBI-08 evaluation scripts added locally |
| Environment | Windows x64; Node.js v24.19.0; npm 11.17.0 |
| Network | Ethereum Sepolia, chain ID 11155111 |
| Registry | 0x1C429BDC99bCD3D3045C78a6333b69aab848B019 |
| Source verification | Etherscan exact match; Solidity 0.8.28 |
| RPC provider | Infura |
| Dataset | Synthetic Energy, version 1; 45 rows |
| Page size | Maximum 20 rows |
| Previous regression results | 41 backend, 12 Solidity and 3 frontend tests passed |
| Evidence references | PBI-06, PBI-07, Sepolia transaction records, browser Network screenshots and private synthetic experiment records |

## Performance evaluation

Date: 21 December 2026.

Twenty sequential requests were made through the local frontend and
backend using an accepted Sepolia agreement. The dataset, page size,
offset, wallet and deployment remained unchanged. Browser cache was
disabled and no network throttling was configured.

Agreement:
0xe54701fe790d1ad7c2c459080b501a337b4afd3aac64902114a4b8f966625d0a

### Recorded response times (milliseconds)

1470, 2410, 2050, 2450, 2240, 3080, 1630, 1680, 1510, 1620,
1650, 1510, 1190, 1020, 1000, 1000, 1490, 1080, 1530, 996.

| Metric | Observed result |
|---|---:|
| Measured trials | 20 |
| Successful HTTP 200 responses | 20 |
| Failed measured requests | 0 |
| Success rate | 100% |
| Minimum | 996 ms |
| Maximum | 3080 ms |
| Mean | 1630.3 ms |
| Median (middle pair average) | 1520 ms |
| P95 (nearest rank) | 2450 ms |
| Sample standard deviation | 565.8 ms |
| Rows disclosed during measured requests | 400 |
| Distinct rows requested during measurements | 20 |

Retrospective calculation from the recorded series (23 December 2026):
the first ten requests averaged 2014.0 ms; the second ten averaged
1246.6 ms. The latter is about 38.1% lower. This is descriptive;
connection reuse, RPC variability, or other factors may explain the
trend. It is not proof of a warmup mechanism.

The initial setup and pagination requests were outside the
20-trial measurement series. The release log recorded 24 successful
requests and 465 cumulative rows for the agreement: 21 requests at
offset 0, two at offset 20 and one at offset 40.

After confirmed revocation, the backend denied effective permission
and the subsequent dataset request returned HTTP 403 in 1050 ms.
No dataset page was displayed. Previously disclosed synthetic
information remained unaffected.

Browser timings are rounded and include local HTTP and backend
processing, including blockchain verification over RPC.
The experiment does not isolate individual processing components
or establish production scalability. No pure Web2 implementation
was benchmarked.

A follow-up experiment is specified in docs/refinement/review-corrections.md.
It compares local-chain and Sepolia requests and the parallel RPC
reader; results remain pending and the historical data are unchanged.

## Independent verification and gas consumption — AM01

PBI-07 demonstrated verification of creation, acceptance and
revocation independently of the sender application. Dataset and
agreement fingerprints matched the authorised off-chain artefacts.

| Operation | Gas used | Transaction fee (wei) |
|---|---:|---:|
| Create | 685576 | 1028375037088024 |
| Accept | 357255 | 535889117077110 |
| Revoke | 211345 | 317021670893575 |
| Total | 1254176 | 1881285825058709 |

Each value represents one observed Sepolia transaction from PBI-07.
The transactions used MetaMask delegated single-call execution,
so the measurements include delegated execution. They are not
isolated contract execution costs or mainnet cost estimates.

The reviewer observed different local gas measurements under older
gas rules (deploy 463733; create 117388; accept 52881; revoke 30791).
These are reviewer-reported comparison values, not rerun here.
The observed Sepolia deployment used 3123077 gas and was not a
MetaMask delegated transaction. Delegation alone cannot explain
the difference. The Ethereum Foundation confirms that Glamsterdam
activated on Sepolia on 6 October 2026, and the upgrade includes
EIP-8037 state-creation gas pricing changes. Changed gas rules are
a plausible contributor, but a controlled comparison with matching
fork, bytecode, state and transaction execution path is still needed.
Do not attribute the full difference to a single cause.

Sources:
- https://blog.ethereum.org/2026/12/01/glamsterdam-hoodi-reschedule
- https://blog.ethereum.org/2026/09/17/glamsterdam-testnet-announcement
- https://eips.ethereum.org/EIPS/eip-8037

Independent verification establishes evidence of recorded lifecycle
actions and matching commitments. It does not establish honesty of
the institution, legal consent, actual data usage or completeness
of off-chain records. The verifier still depends on RPC observations
and the selected network.

## Institutional database modification — AM01

On 20 December 2026, the controlled experiment modified the terms
in a disposable copy of the synthetic institutional database.

Original terms fingerprint:
0xf324adf7897b1ca590f97d22546a2319f79b8a23a748288e84d8adf11e3834ff

Modified terms fingerprint:
0x468a40784086dc0a6fd6642cab1d65b00777410851671770cc20df91612716b2

The modified fingerprint differed from the recorded commitment.
The blockchain agreement and its historical state remained unchanged.

This demonstrates detection of inconsistent supplied artefacts,
rather than prevention of institutional database modification.
The institution can still omit records or bypass its own backend.

## Future-access termination — AM02

PBI-06 demonstrated exact-boundary expiry, on-chain revocation
and institutional withdrawal before blockchain revocation.

PBI-07 and PBI-08 demonstrated successful Sepolia access followed
by HTTP 403 after confirmed revocation.

Termination denies future authorised API requests. It does not
recall information previously disclosed or technically enforce
purpose restrictions and redistribution conditions.

## Simulated off-chain erasure — AM04

| Record | Before | After logical deletion |
|---|---:|---:|
| Application | 1 | 0 |
| Review | 1 | 0 |
| Release | 1 | 0 |

All target records were logically removed from a disposable SQLite
copy. The original source record counts were preserved.

The receiver address, dataset fingerprint, agreement fingerprint,
expiry, acceptance and revocation state remained available and
unchanged on-chain.

No blockchain transaction was submitted during this experiment.
The original database, backups, dataset files, recipient copies
and wallet addresses were not erased. Ordinary filesystem deletion
does not establish secure physical erasure.

Public wallet addresses and fingerprints may remain linkable
to external information. Hashing does not automatically guarantee
anonymity. No GDPR compliance or complete erasure claim is made.

## Web2 comparative evaluation

This is an analytical comparison, not a measured benchmark.

| Alternative | Benefits | Limitations |
|---|---|---|
| Institutional database | Simple operation, controlled disclosure and flexible data management | Operator controls records and availability; independent verification requires additional safeguards |
| Digitally signed records | Evidence of authenticity and integrity for available records | Key custody, missing records, transaction ordering and availability remain concerns |
| Cryptographically protected or independently witnessed audit logs | Can expose record modification and support external verification without blockchain | Trust in witnesses or anchors; retention and operational overhead |
| DataPact hybrid blockchain architecture | Shared lifecycle evidence and verification against independent commitments | Public metadata, network and RPC dependencies, transaction fees, key management and centralised off-chain enforcement |

Applying Wust and Gervais (2018), multiple parties and independent
verification requirements provide a motivation for shared records.
However, DataPact retains an institutional backend, and the sender
and receiver are known participants. Blockchain is not necessary
for every aspect of the system.

Signed or externally witnessed records could provide comparable
integrity benefits under different trust assumptions. The prototype
does not demonstrate that blockchain is the uniquely appropriate
or superior solution.

## Article 36 technical assessment — AM03

See article-36.md for the requirement-to-function-to-test assessment.

Specific technical properties were partially demonstrated.
A complete conformity assessment was not performed.

## Quantum-related limitations

Future sufficiently capable quantum computers could threaten
current elliptic-curve signatures used for wallet authentication
and blockchain transactions. Hash-based commitments have different
quantum security considerations.

Possible future mitigation includes migration to standardised
post-quantum signatures, hybrid approaches and updated wallet and
contract verification mechanisms. Preserving confidence in legacy
records and managing migration remain challenges.

No post-quantum implementation or present quantum-resistance
claim is made.

Reference: NIST Post-Quantum Cryptography:
https://csrc.nist.gov/projects/post-quantum-cryptography

## Exploratory feedback

No independent participant feedback was recorded for this evaluation. Usability findings are limited to developer-led functional testing.
No participant observations have been assumed.

## Research question and conclusion

The experiments support the feasibility of using smart contracts
as part of a hybrid research data access management prototype.

DataPact provides independently verifiable evidence of selected
agreement commitments and lifecycle actions while its institutional
backend enforces conditional access to synthetic data.

The benefits are limited by institutional trust, public metadata
persistence, transaction overhead, RPC dependencies and the
inability to control information after disclosure.

The findings demonstrate technical feasibility in the tested
environment, not production readiness, superiority over all Web2
alternatives or regulatory conformity.

## Residual limitations and closure

- Original A01-A23 acceptance definitions require reconciliation.
- Development dependency audit findings remain documented in PBI-06.
- Performance measurements are limited to one environment and
  20 sequential Sepolia requests.
- No independent participant study has been assumed.
- No production scalability, mainnet cost or formal security proof.
- Final regression verification passed. Functional feature-freeze baseline: 2d9cc06; final delivery remains subject to review.

## References

- PBI-06 and PBI-07 recorded evidence.
- Regulation (EU) 2023/2854, Article 36:
  https://eur-lex.europa.eu/eli/reg/2023/2854/oj
- Wust, K. and Gervais, A. (2018). Do you Need a Blockchain?
  DOI: 10.1109/CVCBT.2018.00011.
- NIST Post-Quantum Cryptography project.

## Final regression results — 21 December 2026

| Verification | Result |
|---|---|
| Frontend production build | PASS |
| Backend TypeScript build | PASS |
| Backend tests | 41/41 PASS |
| Solidity contract tests | 12/12 PASS |
| Frontend session tests | 3/3 PASS |
| Total automated tests | 56/56 PASS |
| Blockchain TypeScript verification | PASS |
| Access measurement script syntax | PASS |
| Synthetic erasure script syntax | PASS |

No regression failures were observed in the executed checks.
