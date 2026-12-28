# DataPact — As-built Software Architecture

Logical views of the implemented research prototype and its local development deployment. The diagrams describe the application as built, not a production deployment specification.

## 1. Overall System Architecture

```mermaid
flowchart TB
    S["Institutional sender"] --> UI
    R["Research receiver"] --> UI

    subgraph Browser["Client environment"]
        UI["React + TypeScript frontend<br/>Browser application"]
        ETH["ethers BrowserProvider"]
        MM["MetaMask wallet<br/>Wallet private keys remain in MetaMask"]
        UI <--> ETH
        ETH <-->|"Wallet requests and signatures"| MM
    end

    subgraph Institution["Institutional environment"]
        DEV["Vite development server<br/>127.0.0.1:5173<br/>Also builds production frontend assets"]
        API["Node.js + Express + TypeScript<br/>127.0.0.1:3001<br/>Effective access decision"]
        DB[("SQLite<br/>datapact.sqlite")]
        CSV[("Prepared private CSV repository")]
        DEV -->|"/api development proxy"| API
        API <-->|"Metadata, approvals and release records"| DB
        API -->|"Read and verify dataset bytes"| CSV
    end

    subgraph Chain["Configured blockchain network"]
        REG["AgreementRegistry<br/>Ethereum Sepolia or local Hardhat"]
    end

    UI <-->|"JSON HTTP / Bearer session in local development"| DEV
    MM <-->|"Read calls and signed transactions via wallet RPC"| REG
    API -->|"Read-only JSON-RPC"| RPC["Configured backend RPC provider"]
    RPC --> REG
    UI -->|"Sepolia explorer links"| SCAN["Etherscan"]
    SCAN -.->|"Public blockchain inspection"| REG
```

## 2. Frontend Architecture

```mermaid
flowchart TB
    ENTRY["main.tsx"] --> APP["App.tsx / Site"]
    APP --> NAV["navigation.tsx<br/>Browser History API"]
    APP --> ROUTES["workspace-routes.ts<br/>Workspace route and role checks"]
    APP --> THEME["ThemeToggle.tsx / theme.ts"]
    THEME --> PREF[("localStorage<br/>Appearance preference only")]
    APP --> PUB["PublicPages.tsx<br/>Home, About, Research, Help, Support"]
    APP --> ROLE["RoleSelection<br/>Public sign-in route"]
    ROLE -->|"Choose workspace route"| ROUTES
    AUTH["useAuthentication.ts<br/>Challenge, login, logout"]
    APP --> AUTH
    AUTH --> GATE["session.ts<br/>In-memory session gate"]
    AUTH <-->|"Sign message and wallet events"| WALLET["MetaMask"]

    ROUTES -->|"Authenticated sender"| SEND["Sender dashboard"]
    ROUTES -->|"Authenticated receiver"| RECV["Receiver dashboard"]
    ROUTES -->|"No matching role on workspace route"| SIGN["SignIn"]
    SIGN --> AUTH

    SEND --> ADMIN["Admin.tsx<br/>Overview, registry, release records"]
    SEND --> WORK["Workspace in App.tsx"]
    RECV --> ROV["ReceiverOverview in App.tsx"]
    RECV --> WORK

    WORK --> CAT["Catalogue.tsx<br/>Catalogue and sender registration"]
    WORK --> GOV["Governance.tsx<br/>ApplicationForm and ApplicationList"]
    GOV --> REVIEW["ReviewPanel<br/>Sender reviews"]
    WORK --> REC["RecordsPanel.tsx<br/>Pagination and status"]
    WORK -->|"Render callback to ApplicationList"| AGR["Agreements.tsx<br/>AgreementPanel"]
    WORK -->|"Render callback: history mode"| EV["AgreementEvidence.tsx"]
    WORK -->|"Render callback: approved receiver agreement"| VIEW["DatasetViewer.tsx<br/>Protected receiver pages"]
    AGR --> EV
    AGR --> COM["commitment.ts<br/>Reconstruct approval binding"]
    AGR --> WIN["event-window.ts<br/>Bounded event queries"]
    AGR <-->|"Read and sign via ethers"| WALLET
    ADMIN <-->|"Deployment inspection via ethers"| WALLET

    AUTH --> CLIENT["fetch / apiFor<br/>Session-bound requests after login"]
    WORK --> CLIENT
    CAT --> CLIENT
    GOV --> CLIENT
    ADMIN --> CLIENT
    ROV --> CLIENT
    AGR --> CLIENT
    EV --> CLIENT
    VIEW --> CLIENT
    CLIENT <-->|"JSON REST requests"| API["Express API /api<br/>Server-side authorisation"]
```

## 3. Backend Architecture

```mermaid
flowchart TB
    UI["HTTP requests"] --> APP["server.ts / app.ts<br/>Node.js Express application"]
    ENV["Environment configuration"] --> CFG["config.ts<br/>Wallet roles, chain and registry"]
    CFG --> APP
    APP --> MW["JSON body limit and no-store headers"]
    MW --> HEALTH["GET /health<br/>Public"]
    MW -->|"/api/challenge and /api/login"| AUTH["authentication.ts<br/>Public challenge and login"]
    AUTH <-->|"Nonces, sessions, rate limits"| MEM[("In-memory maps")]
    MW -->|"Other /api requests"| GATE["authentication.ts<br/>Bearer session middleware"]
    AUTH -->|"Issue session after signature verification"| UI
    GATE <-->|"Validate token and expiry"| MEM
    GATE -->|"Authenticated wallet"| ROUTES["Protected /api route handlers"]
    ROUTES --> LOGOUT["Logout"]
    LOGOUT -->|"Delete session"| MEM

    ROUTES --> CAT["app.ts<br/>Configuration, catalogue, sender registration"]
    ROUTES --> GOV["governance.ts<br/>Receiver applications, sender decisions, evidence"]
    ROUTES --> ADM["admin.ts<br/>Sender summary and releases"]
    ROUTES --> CHECK["access-routes.ts<br/>Point-in-time permission decision<br/>No data release or reusable grant"]
    ROUTES --> VIEW["dataset-viewer.ts<br/>Receiver protected page request"]

    GOV --> COM["agreement-commitment.ts<br/>Canonical terms, binding and salt format"]
    GOV --> HASH["core.ts<br/>SHA-256 and random tokens"]
    CHECK --> PERM["permission.ts<br/>Request-specific authorisation"]
    VIEW --> PERM
    PERM --> COM
    COM --> HASH
    PERM --> HASH

    PERM --> CHAIN["blockchain.ts<br/>Chain, code, roles, agreement, block consistency"]
    CHAIN --> RPC["Configured JSON-RPC provider"]
    RPC --> REG["AgreementRegistry"]

    CAT --> STORE["storage.ts<br/>Repository operations"]
    GOV --> STORE
    ADM --> STORE
    PERM --> STORE
    VIEW -->|"Insert release before response"| STORE
    STORE --> DB[("SQLite database")]
    STORE --> BOUNDED["bounded-file.ts"]
    BOUNDED --> CSV[("Private CSV files")]
    STORE --> PARSE["research-datasets.ts / synthetic-csv.ts<br/>Schema validation"]
    VIEW --> PARSE

    VIEW -->|"Only after verification and release insert"| RESULT["JSON page of at most 20 rows"]
```

## 4. Smart Contract Architecture

### 4.1 Contract class diagram

```mermaid
classDiagram
    class AgreementRegistry {
        +address sender
        +address receiver
        -mapping agreements
        +createAgreement(bytes32 agreementId, address receiver_, bytes32 datasetHash, bytes32 termsHash, uint256 expiry)
        +acceptAgreement(bytes32 agreementId, bytes32 termsHash)
        +revokeAgreement(bytes32 agreementId)
        +getAgreement(bytes32 agreementId) Agreement
        +isAccessActive(bytes32 agreementId) bool
    }

    class Agreement {
        +address receiver
        +bytes32 datasetHash
        +bytes32 termsHash
        +uint256 expiry
        +bool accepted
        +bool revoked
    }

    AgreementRegistry "1" --> "0..*" Agreement : mapping indexed by bytes32 agreementId
    note for AgreementRegistry "Sender and receiver are immutable after deployment."
```

### 4.2 Authorisation, errors and events

```mermaid
flowchart TB
    D["Constructor"] --> ROLE{"Non-zero distinct addresses?"}
    ROLE -->|"No"| IW["InvalidWallets"]
    ROLE -->|"Yes"| IMM["Set immutable sender and receiver"]

    CREATE["createAgreement"] --> SC{"onlySender"}
    REVOKE["revokeAgreement"] --> SR{"onlySender"}
    SC -->|"Wrong caller"| UN["Unauthorised"]
    SR -->|"Wrong caller"| UN
    SC -->|"Valid caller"| VC{"Valid identifier, designated receiver,<br/>non-zero fingerprints and future expiry?"}
    VC -->|"No"| IP["InvalidParameters"]
    VC -->|"Yes"| UNIQUE{"Agreement ID unused?"}
    UNIQUE -->|"No"| EX["AgreementAlreadyExists"]
    UNIQUE -->|"Yes"| NEW["Store agreement<br/>accepted = false; revoked = false"]
    NEW --> CE["AgreementCreated"]

    ACCEPT["acceptAgreement"] --> EA{"Agreement exists?"}
    EA -->|"No"| NF["AgreementNotFound"]
    EA -->|"Yes"| RA{"Caller is recorded receiver?"}
    RA -->|"No"| UN
    RA -->|"Yes"| SA{"Not accepted, not revoked,<br/>block.timestamp before expiry?"}
    SA -->|"No"| IS["InvalidAgreementState"]
    SA -->|"Yes"| MATCH{"Terms fingerprint matches?"}
    MATCH -->|"No"| TM["TermsMismatch"]
    MATCH -->|"Yes"| SETA["Set accepted = true"]
    SETA --> AE["AgreementAccepted"]

    SR -->|"Valid caller"| ER{"Agreement exists?"}
    ER -->|"No"| NF
    ER -->|"Yes"| RV{"Not already revoked?"}
    RV -->|"No"| IS
    RV -->|"Yes"| SETR["Set revoked = true"]
    SETR --> RE["AgreementRevoked"]

    GET["getAgreement"] --> EXISTS{"Agreement exists?"}
    EXISTS -->|"No"| NF
    EXISTS -->|"Yes"| RETURN["Return Agreement record"]
    ACTIVE["isAccessActive"] --> TEST["Return true only when existing,<br/>accepted, not revoked and before expiry"]
```

### 4.3 On-chain agreement state

```mermaid
stateDiagram-v2
    [*] --> NotCreated
    NotCreated --> AwaitingAcceptance: createAgreement
    AwaitingAcceptance --> Accepted: acceptAgreement
    AwaitingAcceptance --> ExpiredUnaccepted: block.timestamp reaches expiry
    Accepted --> ExpiredAccepted: block.timestamp reaches expiry
    AwaitingAcceptance --> Revoked: revokeAgreement
    Accepted --> Revoked: revokeAgreement
    ExpiredUnaccepted --> Revoked: revokeAgreement
    ExpiredAccepted --> Revoked: revokeAgreement
    note right of Accepted
        Active on-chain only before expiry.
        Effective permission is checked by Express.
    end note
    note right of ExpiredUnaccepted
        Expiry is derived from block.timestamp.
        No expiry transaction or stored status enum.
    end note
    note right of Revoked
        Revocation is irreversible.
        The accepted flag and history are retained.
    end note
```

## 5. Data Model

### 5.1 SQLite entity-relationship diagram

```mermaid
erDiagram
    DATASETS ||..o{ APPLICATIONS : "dataset FK"
    APPLICATIONS ||..o{ REVIEWS : "application FK"
    APPLICATIONS ||..o{ RELEASES : "logical agreement reference (no FK)"
    DATASETS ||..o{ RELEASES : "logical dataset reference (no FK)"

    DATASETS {
        TEXT id PK
        TEXT title
        TEXT version
        TEXT digest
    }

    APPLICATIONS {
        TEXT id PK
        TEXT dataset FK
        TEXT receiver
        TEXT purpose
        INTEGER duration
        TEXT status
        TEXT assessment
        TEXT terms
        TEXT binding
    }

    REVIEWS {
        TEXT id PK
        TEXT application FK
        TEXT decision
        TEXT assessment
        INTEGER reviewed_at
    }

    RELEASES {
        TEXT id PK
        TEXT agreement
        TEXT dataset
        TEXT version
        TEXT receiver
        INTEGER offset
        INTEGER row_count
        INTEGER released_at
    }
```

### 5.2 Agreement binding for new approvals

```mermaid
flowchart TB
    CSV["Exact registered CSV bytes"] -->|"SHA-256"| DH["datasetHash"]
    APP["Application ID, purpose, dataset ID and version"] --> TERMS
    DH --> TERMS["Canonical terms JSON<br/>Receiver, chain ID, registry address,<br/>expiry, conditions, commitmentVersion = 2"]
    SALT["Random 256-bit salt"] --> TERMS
    TERMS -->|"UTF-8 SHA-256"| TH["termsHash"]
    TERMS --> DB[("Off-chain exact terms JSON and binding")]
    TH --> DB
    DH --> DB
    DH --> REG["On-chain Agreement record<br/>Mapping keyed by agreement ID"]
    TH --> REG
    ID["Agreement ID, receiver and expiry"] --> REG
    ID --> DB
    DEP["Chain ID and registry address"] --> DB
    DEP --> TERMS
    REG --> FLAGS["accepted / revoked"]
```

The version-2 format includes a salt in the exact hashed terms, never as a public contract field. Historical unsalted agreements can be inspected or revoked, but the application does not allow new creation or acceptance of legacy terms.

## 6. Agreement Lifecycle

### 6.1 Authentication and institutional agreement creation

```mermaid
sequenceDiagram
    actor R as Receiver
    participant UI as Frontend
    participant API as Express API
    participant DB as SQLite
    actor S as Sender
    participant C as AgreementRegistry

    R->>UI: Select receiver wallet in MetaMask
    UI->>API: POST /api/challenge with wallet
    API-->>UI: Single-use challenge and nonce
    UI->>R: Request message signature through MetaMask
    R-->>UI: Signature
    UI->>API: POST /api/login with nonce and signature
    API->>API: Consume nonce and verify wallet signature
    API-->>UI: In-memory bearer session and role
    R->>UI: Submit access application
    UI->>API: POST /api/applications
    API->>DB: Store pending application
    Note over R,S: Each role uses its own authenticated wallet session.
    S->>UI: Authenticate with sender wallet using same challenge flow
    S->>UI: Review pending application
    UI->>API: POST /api/applications/:id/review

    alt Institutional rejection
        API->>DB: Rejected status and review evidence
    else Institutional approval
        API->>DB: Approved status, salted terms, binding and review
        Note over API,DB: Expiry begins at institutional approval
        S->>UI: Create on-chain agreement
        UI->>API: Read configuration, application and dataset metadata
        UI->>UI: Reconstruct binding and verify wallet and deployment
        UI->>API: Re-read approval before signature
        S->>UI: Approve transaction in MetaMask
        UI->>C: Submit createAgreement via wallet provider
        C-->>UI: Transaction receipt and creation event on success
        UI->>UI: Check receipt status and refresh state
        R->>UI: Authenticate again if switching from sender wallet
        R->>UI: Review exact terms and explicitly consent
        UI->>API: Re-read approval and deployment configuration
        UI->>UI: Verify binding, agreement and wallet
        R->>UI: Approve transaction in MetaMask
        UI->>C: Submit acceptAgreement via wallet provider
        C-->>UI: Transaction receipt and acceptance event on success
        UI->>UI: Check receipt status and refresh state
        Note over UI,C: One confirmation is awaited. This is not proof of finality.
        Note over UI,C: Rejected, failed or unconfirmed transactions do not establish success.
    end

    opt Withdrawal of an approved application
        S->>UI: Use authenticated sender session and withdraw approval
        UI->>API: POST review with withdrawn decision
        API->>DB: Withdrawn status and review evidence
    end

    opt Separate revocation of an existing agreement
        S->>UI: Use authenticated sender session and revoke existing agreement
        UI->>C: Sender signs revokeAgreement via MetaMask
        C-->>UI: Revocation receipt on success
        UI->>UI: Check receipt status and refresh state
    end
```

### 6.2 Protected data access

```mermaid
sequenceDiagram
    actor R as Receiver
    participant U as DatasetViewer
    participant A as Express API
    participant P as Permission service
    participant D as SQLite and CSV repository
    participant B as Blockchain RPC

    R->>U: Request dataset page
    U->>A: GET /api/datasets/:dataset/agreements/:id/rows

    alt Missing or expired session
        A-->>U: HTTP 401 - no data
    else Invalid query or offset
        A-->>U: HTTP 400 - no data
    else Authenticated request with valid offset
        A->>P: Prepare request-specific permission
        P->>D: Read approval, registered metadata and binding
        P->>P: Check receiver, ID, configuration, approved status, expiry and reconstructed terms
        alt Preliminary permission denied
            P-->>A: Permission denied without RPC call
            A-->>U: HTTP 403 (401 if session invalid)
        else Local checks valid
            P->>B: Read chain ID and latest block
            P->>B: Read code, sender, receiver and agreement at block
            P->>B: Recheck block header
            alt RPC, deployment verification or deadline failure
                P-->>A: VerificationUnavailable
                A-->>U: HTTP 503 (401 if session invalid)
            else Verified agreement absent
                P-->>A: Permission denied
                A-->>U: HTTP 403 (401 if session invalid)
            else Verified chain observation
                P-->>A: Single-use authorisation callback
                A->>P: Invoke callback with current session check and requested dataset
                P->>D: Re-read local approval and metadata
                P->>P: Check binding, registered dataset, chain flags and expiry
                P->>D: Read exact bounded CSV bytes
                P->>P: Verify SHA-256, current clock and session
                alt Final permission denied
                    P-->>A: Permission denied
                    A-->>U: HTTP 403 (401 if session invalid)
                else Effective permission valid
                    P-->>A: Verified bytes and binding
                    A->>A: Parse those bytes and select up to 20 rows
                    A->>A: Final synchronous session and expiry check
                    alt Invalid CSV or final check fails
                        A-->>U: HTTP 403 (401 if session invalid)
                    else Ready to release
                        A->>D: Insert release metadata
                        alt Release record persisted
                            A-->>U: HTTP 200 - bounded JSON page
                        else Release persistence fails
                            A-->>U: HTTP 403 (401 if session invalid)
                        end
                    end
                end
            end
        end
    end
    Note over U,A: Every subsequent page repeats verification. No reusable access grant.
    Note over U,A: A disconnected request may finish without a response.
    Note over U,A: Viewer rejects stale or expired responses and clears the displayed page at expiry.
```

## 7. On-chain and Off-chain Responsibilities

| On-chain — AgreementRegistry | Off-chain — institutional application |
| --- | --- |
| Fixed sender and receiver addresses | Wallet challenges and authenticated sessions |
| Agreement ID and receiver address | Research applications and institutional assessments |
| Dataset SHA-256 fingerprint | Original CSV bytes and registered metadata |
| Terms SHA-256 fingerprint | Exact terms JSON, salt for new approvals, deployment binding |
| Expiry timestamp | Approval, rejection and withdrawal decisions |
| Acceptance and revocation flags | Effective permission and bounded dataset retrieval |
| Creation, acceptance and revocation events | Review history and page-release metadata |

## 8. Trust Boundaries

```mermaid
flowchart TB
    subgraph User["User-controlled environment"]
        UI["Browser and frontend"]
        W["MetaMask<br/>Wallet keys and signatures"]
        COPY["Previously disclosed data"]
        UI <--> W
    end

    subgraph Institutional["Institution-controlled environment"]
        API["Backend<br/>Actual data release authority"]
        S["Private storage<br/>SQLite and CSV"]
        API <--> S
    end

    subgraph External["Configured blockchain infrastructure"]
        RPC["Configured RPC provider<br/>Reported chain state"]
        C["AgreementRegistry<br/>Public fingerprints and lifecycle events"]
        RPC --> C
    end

    UI <-->|"HTTP challenge and session-bound requests"| API
    W -->|"Signed lifecycle transactions via wallet provider"| C
    API -->|"Read-only verification"| RPC
    UI -->|"Received page may be copied"| COPY
    C -->|"Public agreement evidence"| OBS["Independent observer"]
    InstitutionalEvidence["Institution-controlled release records<br/>Not proof of actual reading"] -.-> S

    InstitutionalLimit["Institutional operator can bypass its own server"] -.-> API
    ProviderLimit["Block consistency is not proof of freshness or finality"] -.-> RPC
    DisclosureLimit["Withdrawal and revocation cannot recall disclosed data"] -.-> COPY
    PrivacyLimit["Public addresses and fingerprints may be linkable"] -.-> C
```
