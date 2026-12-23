# DataPact — as-built architecture

Revision: PRF-02 with review corrections, 23 December 2026.
The original proposal is preserved; these diagrams describe the implemented system.

```mermaid
flowchart LR
  S[Institutional sender wallet] --> UI[React and TypeScript frontend]
  R[Receiver wallet] --> UI
  UI -->|Signed challenge and session-bound HTTP| API[Express API]
  API --> DB[(SQLite approvals, reviews, releases)]
  API --> CSV[Private repository CSV copies]
  API -->|Read-only JSON RPC| REG[AgreementRegistry on Sepolia or local chain]
  UI -->|MetaMask signed lifecycle transactions| REG
  UI -->|Bounded event lookup| REG
```

React uses browser history navigation and a shared in-memory session gate,
not React Router. The backend is the actual access decision point.
The configured RPC provider and institutional operator remain trust boundaries.

## Contract

```mermaid
classDiagram
  class AgreementRegistry {
    +address sender
    +address receiver
    +createAgreement(bytes32 id, address receiver, bytes32 datasetHash, bytes32 termsHash, uint256 expiry)
    +acceptAgreement(bytes32 id, bytes32 termsHash)
    +revokeAgreement(bytes32 id)
    +getAgreement(bytes32 id) Agreement
    +isAccessActive(bytes32 id) bool
  }
  class Agreement {
    +address receiver
    +bytes32 datasetHash
    +bytes32 termsHash
    +uint256 expiry
    +bool accepted
    +bool revoked
  }
  AgreementRegistry --> Agreement : mapping by bytes32 ID
```

There is no on-chain requestAccess function or enum status: institutional
application status is off-chain. Public events record creation, acceptance
and revocation. The exact deployed contract and ABI are unchanged.
New approvals append commitmentVersion=2 and a random 256-bit salt to
the canonical terms JSON. The public contract still receives SHA-256
fingerprints only. The salt is confidential off-chain material; the sender
and designated receiver may inspect it through authenticated access.

## Access lifecycle

```mermaid
sequenceDiagram
  participant R as Receiver
  participant B as Institutional backend
  participant S as Sender
  participant C as AgreementRegistry
  R->>B: Submit research access request
  S->>B: Review and approve; bind salted terms
  S->>C: Create agreement
  R->>C: Accept matching terms
  R->>B: Request protected page
  B->>C: Verify deployment and agreement at one block
  alt Valid conditions and audit insert
    B-->>R: HTTP 200 bounded page
  else Verification unavailable
    B-->>R: HTTP 503 no page
  else Permission denied
    B-->>R: HTTP 403 no page
  end
  S->>B: Withdraw institutional approval
  S->>C: Revoke agreement explicitly
```

Each request rechecks roles, approval binding, expiry, wallet session,
dataset hash, accepted/revoked flags and block consistency. Independent
RPC reads overlap in three stages, but all seven requests remain required
for the normal successful path. The final synchronous recheck and
release record precede the page response. No reusable access grant exists.
Release records describe server-authorised disclosure, not actual reading.

## Limits

The institution can omit records or bypass its own server. Independent
registry observations can reveal inconsistent commitments but cannot
prove honesty or actual data use. Signed or independently witnessed logs
could deliver similar integrity under different trust assumptions.
Revocation and withdrawal do not recall previously disclosed information.
Public source datasets remain publicly available under their licences.
