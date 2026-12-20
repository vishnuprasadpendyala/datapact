# PBI-07 - Sepolia evidence record

Experiment date: 2026-12-20.

| Item | Actual value or evidence reference |
|---|---|
| Integration baseline | 5a565fc |
| Compiler and build profile | Solidity 0.8.28, production, Cancun, optimiser enabled with 200 runs |
| Network | Ethereum Sepolia, chain ID 11155111 |
| Registry | 0x1C429BDC99bCD3D3045C78a6333b69aab848B019 |
| Constructor roles | Expected synthetic demonstration sender and receiver verified |
| Deployment transaction | 0xcf1af428d44b645db72fa0d61c65f3cc00fd2498627aef9561aa4d20941534af |
| Deployment block | 12375649 |
| Deployment gas used | 3123077 |
| Etherscan verification | Exact Match |
| Source SHA-256 | 0xec249a1d972eb1e59e9f35f1ac3f16ac83b246f6e3ae268853725bddca4ed181 |
| Runtime bytecode SHA-256 | 0x84253ed7c54d416678a5b5e27fc187939e2b0bae4f3d9300f8cfb25e7da0c101 |
| Runtime verification block | 12375695 |
| Agreement ID | 0x2b0863c02f54e500b4e81ff61ddb23c33c21b3a8f7ffd68130506150cf2c654d |
| Dataset | Synthetic Energy, version 1 |
| Dataset fingerprint | 0x706d00c4e5062bf29bbf809b5bee0b0a0abfb51b1d5ae1dc01356b1cf304db35 |
| Terms fingerprint | 0xf324adf7897b1ca590f97d22546a2319f79b8a23a748288e84d8adf11e3834ff |
| Expiry | 1797850360 |
| Creation transaction | 0xfd43601035a6242e0bada5c9bde3809eee11f7e1388e44892d88766e4c70b72d |
| Acceptance transaction | 0x5d5fd8f99af65a4c7efb88506522e3602b4efe4c7d6e9c865405fe07c86692ec |
| Revocation transaction | 0x8959c08d26dfe90cfc8d7d7c819edeb11f49d1a47aa497132986f630b3b01db0 |
| Final observed state | Accepted and revoked flags both true |
| Access before revocation | HTTP 200; 20 synthetic rows |
| Access after revocation | HTTP 403; no additional successful dataset release |
| Off-chain fingerprint comparisons | Both matched their on-chain commitments |
| Incorrect transaction ordering | Rejected; exit code 1 |
| Regression testing | 41 backend, 12 contract and 3 frontend tests passed |
| Source and compiler evidence | Private archive contains source, configuration, deployment artefacts, build-info, deployed addresses and Ignition journal |

## Transaction measurements

| Operation | Block | Gas used | Fee in testnet wei |
|---|---:|---:|---:|
| Creation | 12375793 | 685576 | 1028375037088024 |
| Acceptance | 12375799 | 357255 | 535889117077110 |
| Revocation | 12375818 | 211345 | 317021670893575 |

## Integration finding and correction

MetaMask executed all three lifecycle operations through its DelegationManager
at 0xdb9B1e94B5b69Df7e401DDbedE43491141047dB3.

The original evidence utility rejected these transactions because it assumed
that the transaction destination must be the AgreementRegistry.

The corrected utility validates the observed single-execution delegation format,
including the inner registry destination, zero transferred value, exact function
payload, expected sender, ordered receipts, registry-originated events and final
agreement state. All three transactions passed the corrected verification.

Unsupported delegation formats remain rejected. Comprehensive arbitrary smart
account compatibility is outside the scope of this implementation.

## Independent inspection and limitations

Verification was performed on 2026-12-20 using a read-only RPC utility separate
from the DataPact backend and Etherscan source verification.

Explorer reference:
https://sepolia.etherscan.io/address/0x1C429BDC99bCD3D3045C78a6333b69aab848B019#code

The inspected inner registry calls and lifecycle events contain wallet addresses,
identifiers, fingerprints and expiry information, but no readable research
purpose, privacy assessment or CSV contents.

Public addresses and fingerprints remain linkable. Verification is not evidence
of actual data reading, legal consent, complete off-chain logging, regulatory
conformity or permanent testnet availability. RPC trust and blockchain finality
remain relevant limitations.

The measured transaction fees include delegation overhead and are not mainnet
cost estimates. No independent third-party human audit is claimed.

Original A13 and A22 definitions remain subject to acceptance register
reconciliation.
