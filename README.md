# DataPact

**Blockchain-assisted research data access management**

Non-governmental organisations like the AI Institute, operating in the field of technology governance connect corporations, research institutions, and academia. They may frequently work with confidential data, which requires them to maintain control over datasets whilst ensuring access for authorised personnel. While conventional data sharing applications facilitate permissions, they, in comparison, fall short in terms of creating an independent audit trail (Wüst and Gervais, 2018), as they rely heavily on institutionally controlled mechanisms. DataPact is a blockchain-based access management prototype that separates (i) the power of granting access to the dataset and (ii) the control over the evidence of the agreed terms.

The application allows organisations to register datasets and evaluate approval requests to either approve or reject them. Interested parties can request access and accept approvals from the sending organisations.

## Features

| Sender | Receiver |
| --- | --- |
| Register datasets in the DataPact application | Explore datasets |
| Evaluate purpose, risks and safeguards | Seek access approval through an application |
| Approve or reject permission | Accept terms using a wallet after the review |
| Create or revoke an on-chain agreement | Check permission and view the dataset |
| Check review history | Check permitted agreement evidence |

* Sender and Receiver dashboards can be accessed through wallets, and access to a specific functionality is established by an authorised wallet address.
* The application has a light mode and dark mode toggle, which helps users switch between two themes easily.
* Content like datasets, agreements, and access applications are paginated, meaning that they are presented in small sections that users can easily read.
* DataPact supports the use of synthetic datasets for testing purposes, and for demonstrations, it uses publicly available datasets.

### DataPact homepage

![DataPact homepage](docs/assets/homepage.png)

### Sender dashboard

![Sender dashboard — institutional workspace](docs/assets/sender-dashboard.png)

### Receiver dashboard

![Receiver dashboard — researcher workspace](docs/assets/receiver-dashboard.png)

### Smart contract

 AgreementRegistry.sol is responsible for handling data access agreements. Wallet addresses of the receiver and the sender are specified during deployment, meaning that only the designated wallet addresses can perform authorised state-changing operations. Contract records can be inspected through public read functions. For efficient retrieval and storage, agreements are stored in a mapping with the help of a unique identifier. The contract, furthermore, uses access control modifiers, custom errors, and input validation. Unauthorised operations are prevented as a consequence. Moreover, to minimise gas consumption, the contract stores hashes of agreements on the chain rather than storing terms and original datasets.

| Function | Purpose |
| --- | --- |
| `createAgreement` | Stores approved agreement |
| `acceptAgreement` | Record acceptance of matching terms |
| `revokeAgreement` | Record irreversible revocation |
| `getAgreement` | Read the registered record |
| `isAccessActive` | Read the on-chain conditions for access |

### Blockchain registry verification

![Blockchain registry verification](docs/assets/registry-verification.png)

*Verification of the Sepolia smart contract deployment, bytecode fingerprint and authorised wallet roles.*

### Blockchain agreement state

![Blockchain agreement state](docs/assets/agreement-lifecycle1.png)

*Historical agreement demonstrating institutional approval and on-chain revocation.*

### Blockchain transaction history

![Blockchain transaction history](docs/assets/agreement-lifecycle2.png)

*Blockchain transaction history interface supporting inspection of agreement lifecycle events within bounded block ranges.*

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite, CSS, ethers.js |
| Backend | Node.js, TypeScript, Express, SQLite, SHA-256 |
| Blockchain | Solidity 0.8.28, Hardhat 3, Ignition, ethers.js, Ethereum Sepolia |
| Authentication | MetaMask, signed one-time challenges and expiring backend sessions |
| Testing | Vitest, Supertest, Hardhat, Mocha and Chai |
| Version control | Git and GitHub |

## Evaluation

The results below are developer-observations from **24–25 December 2026**, using refinement revision [`1228881`](https://github.com/vishnuprasadpendyala/datapact/commit/122888145d07ca7f88c312882898e3bdbc0bdce8), merged to `main` through [PR #21](https://github.com/vishnuprasadpendyala/datapact/pull/21).

### Automated regression and build

| Suite | Passed |
| --- | ---: |
| Backend — Vitest | 56/56 |
| Smart contract — Hardhat/Mocha | 12/12 |
| Frontend — Vitest | 21/21 |
| **Total** | **89/89** |

The production dependency audit showed no vulnerabilities. The frontend and the backend built successfully, and the smart contract testing had 100% coverage. With regard to gas consumption, the contract deployment consumed 855,880 gas units, while the following operations consumed.

Agreement revocation - 39,740 units (avg.)

Agreement acceptance - 53,444 units (avg.)

Agreement creation - 118,795 units (avg.)

### Automated test reports

#### Backend testing — Vitest

![Backend test report](docs/assets/backend-test-report.png)

#### Frontend testing — Vitest

![Frontend test report](docs/assets/frontend-test-report.png)

#### Smart contract testing — Hardhat and Mocha

![Smart contract test report](docs/assets/smart-contract-test-report.png)

### Smart contract code coverage

![Smart contract coverage report](docs/assets/smart-contract-coverage.png)

### Smart contract gas evaluation

![Smart contract gas report](docs/assets/smart-contract-gas-report.png)

### Production build and dependency audit

![Production build and dependency audit](docs/assets/build-audit-report.png)

### Supporting Experimental Evidence

| Evidence | Description |
| --- | --- |
| [Hardhat performance](docs/evidence/performance-hardhat.json) | Local protected-data retrieval measurements |
| [Sepolia performance](docs/evidence/performance-sepolia.json) | Testnet protected-data retrieval measurements |
| [Hardhat transaction receipts](docs/evidence/hardhat-receipts.json) | Lifecycle transactions and gas consumption |
| [Sepolia agreement lifecycle](docs/evidence/sepolia-lifecycle.json) | On-chain agreement verification and transaction evidence |

### Protected-data performance


| Metric | Local Hardhat | Sepolia |
| --- | ---: | ---: |
| Successful requests | 20/20 | 20/20 |
| Minimum | 58.954 ms | 481.023 ms |
| Median | 71.330 ms | 558.302 ms |
| P95 | 99.296 ms | 883.671 ms |
| Maximum | 122.539 ms | 1,123.394 ms |

### Protected-data access evidence

![Hardhat page release audit](docs/assets/hardhat-page-release-audit.png)

![Sepolia page release audit](docs/assets/sepolia-page-release-audit.png)

![Sepolia permission request timings](docs/assets/sepolia-permission-request-timings.png)

- [Hardhat performance measurement data](docs/evidence/hardhat-measurement-transcript.json)

### Conditional access and failure handling

| Scenario | Observed outcome |
| --- | --- |
| Approved, accepted and valid agreement | HTTP 200; bounded dataset page |
| RPC proxy stopped | HTTP 503; no protected page displayed |
| Institutional withdrawal before on-chain revocation | HTTP 403 while the on-chain agreement remained accepted |
| On-chain revocation | Subsequent access denied; prior release metadata retained |

Local institutional evidence retained 21 successful releases (420 cumulative row disclosures, including repeated reads of the same 20 rows). No additional successful release was recorded during the demonstrated failure and withdrawal checks.

<!-- SCREENSHOT: docs/assets/protected-page.png — authorised synthetic page. -->
<!-- SCREENSHOT: docs/assets/fail-closed-503.png — actual network response and no displayed page. -->
<!-- SCREENSHOT: docs/assets/withdrawn-403.png — accepted on chain but backend denies access. -->
<!-- SCREENSHOT: docs/assets/release-evidence.png — historical release metadata. -->

## Project Structure

DataPact follows a modular architecture where the frontend, backend and blockchain components are separated according to their responsibilities.

```text
datapact/
├── backend/
│   ├── fixtures/                     # Synthetic research datasets
│   ├── scripts/                      # Data import, generation and evaluation
│   ├── src/
│   │   ├── authentication.ts         # Wallet authentication
│   │   ├── governance.ts             # Institutional access governance
│   │   ├── blockchain.ts             # Blockchain interaction and verification
│   │   ├── agreement-commitment.ts   # Cryptographic commitments
│   │   ├── permission.ts             # Effective access control
│   │   ├── dataset-viewer.ts         # Protected dataset retrieval
│   │   ├── research-datasets.ts      # Research dataset management
│   │   ├── storage.ts                # SQLite and off-chain storage
│   │   ├── admin.ts                  # Institutional reporting
│   │   ├── access-routes.ts          # Access API endpoints
│   │   ├── config.ts                 # Environment configuration
│   │   ├── app.ts                    # Express application
│   │   ├── server.ts                 # Backend entry point
│   │   └── *.test.ts                 # Backend automated tests
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
├── blockchain/
│   ├── contracts/
│   │   └── AgreementRegistry.sol     # Agreement lifecycle smart contract
│   ├── ignition/
│   │   └── modules/                  # Smart contract deployment
│   ├── scripts/                      # Sepolia verification and evidence
│   ├── test/
│   │   └── AgreementRegistry.test.ts # Smart contract tests
│   ├── hardhat.config.ts
│   ├── parameters.example.json
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── Admin.tsx                 # Institutional dashboard components
│   │   ├── Agreements.tsx            # Agreement management
│   │   ├── AgreementEvidence.tsx     # Agreement evidence
│   │   ├── Catalogue.tsx             # Research dataset catalogue
│   │   ├── Governance.tsx            # Applications and privacy reviews
│   │   ├── DatasetViewer.tsx         # Protected dataset interface
│   │   ├── PublicPages.tsx           # Public information pages
│   │   ├── RecordsPanel.tsx          # Reusable records component
│   │   ├── ThemeToggle.tsx           # Light and dark themes
│   │   ├── useAuthentication.ts      # Wallet authentication hook
│   │   ├── session.ts                # Session management
│   │   ├── App.tsx                   # Main React application
│   │   ├── main.tsx                  # Frontend entry point
│   │   └── *.test.ts                 # Frontend automated tests
│   ├── index.html
│   ├── vite.config.ts
│   ├── package.json
│   └── tsconfig.json
│
├── docs/
│   ├── assets/                       # Supporting screenshots
│   ├── evidence/
│   │   ├── hardhat-receipts.json
│   │   ├── performance-hardhat.json
│   │   ├── performance-sepolia.json
│   │   └── sepolia-lifecycle.json
│   ├── architecture.md              # Technical architecture
│   └── user-manual.md               # Combined Sender and Receiver manual
│
├── .gitignore
├── LICENSE
├── README.md
├── package.json                      # npm workspace configuration
└── package-lock.json                 # Dependency lockfile
```

## Get Started

### Prerequisites

- Node.js 24 and npm 11
- MetaMask browser extension
- Two distinct Hardhat test wallets
- Git

Use dedicated test wallets. Never use Hardhat's default private keys on public blockchain networks or with real funds.

### 1. Clone the Repository

```powershell
git clone https://github.com/vishnuprasadpendyala/datapact.git
cd datapact
npm ci
```

### 2. Start the Local Blockchain

```powershell
npm run node -w blockchain
```

Keep this terminal running.

### 3. Deploy the Smart Contract

Open a second terminal at the project root and create the deployment configuration:

```powershell
if (-not (Test-Path blockchain/parameters.json)) {
    Copy-Item blockchain/parameters.example.json blockchain/parameters.json
}
```

Update `blockchain/parameters.json` with the public addresses of the designated Sender and Receiver test wallets.

Deploy the AgreementRegistry contract:

```powershell
npm run deploy -w blockchain -- --parameters parameters.json
```

Record the deployed contract address.

### 4. Configure the Backend

```powershell
if (-not (Test-Path backend/.env)) {
    Copy-Item backend/.env.example backend/.env
}
```

Update `backend/.env` with the following configuration:

| Variable | Value |
| --- | --- |
| `RPC_URL` | `http://127.0.0.1:8545` |
| `CHAIN_ID` | `31337` |
| `CONTRACT_ADDRESS` | Deployed AgreementRegistry address |
| `SENDER_ADDRESS` | Sender test-wallet address |
| `RECEIVER_ADDRESS` | Receiver test-wallet address |
| `CONTRACT_CODE_HASH` | Deployed runtime bytecode fingerprint |
| `FRONTEND_ORIGIN` | `http://127.0.0.1:5173` |

<details>
<summary>Calculate the contract bytecode fingerprint</summary>

Replace the address below with the deployed AgreementRegistry address.

```powershell
$registry = "REPLACE_WITH_DEPLOYED_ADDRESS"

if ($registry -notmatch '^0x[0-9a-fA-F]{40}$') {
    throw 'Set the deployed registry address'
}

$code = (Invoke-RestMethod `
    -Uri "http://127.0.0.1:8545" `
    -Method Post `
    -ContentType "application/json" `
    -Body (@{
        jsonrpc = '2.0'
        id = 1
        method = 'eth_getCode'
        params = @($registry, 'latest')
    } | ConvertTo-Json -Compress)).result

if ($code -notmatch '^0x(?:[0-9a-fA-F]{2})+$') {
    throw 'Registry bytecode unavailable'
}

node -e "console.log('0x'+require('node:crypto').createHash('sha256').update(process.argv[1].toLowerCase()).digest('hex'))" $code
```

Copy the resulting fingerprint into `CONTRACT_CODE_HASH`
in `backend/.env`.

The backend uses this fingerprint to verify that it is
interacting with the intended contract deployment.

</details>

### Further Documentation

- [Technical Architecture](docs/architecture.md)
- [Combined Sender and Receiver User Manual](docs/user-manual.md)

Generate new synthetic demo data:

```powershell
npm run generate:demo -w backend
```

Set `DATASET_MODE=synthetic`, `FIXTURE_DIR` to the generated directory and `STORAGE_DIR` to a new directory under `backend/storage/private`. Do not overwrite an existing evaluation store. Start the two applications in separate terminals:

```powershell
npm run dev:api
```

```powershell
npm run dev:web
```

Open <http://127.0.0.1:5173>. Configure MetaMask for Local Hardhat (31337), select the matching sender or receiver account and sign the authentication challenge. End the current session before switching roles.

### Optional: Public research datasets

```powershell
cd backend
npx --no-install tsx scripts/import-world-bank.ts
cd ..
```

Set `DATASET_MODE=public`, configure `FIXTURE_DIR` using the generated directory and use a new private `STORAGE_DIR`.

### Optional: Ethereum Sepolia

To use an existing verified Sepolia deployment, configure the backend with `CHAIN_ID=11155111`, the Sepolia RPC URL, registry address, designated wallet addresses and matching runtime bytecode fingerprint. Select Sepolia in MetaMask.

Keep all private credentials outside Git.

## Run the tests

```powershell
npm run build
npm test
npm run test -w blockchain
npx --no-install vitest run frontend/src/session.test.ts frontend/src/commitment.test.ts frontend/src/workspace-routes.test.ts frontend/src/research.test.ts frontend/src/theme.test.ts frontend/src/event-window.test.ts
npx --no-install tsc --noEmit -p blockchain/tsconfig.json
```

## Licence

[MIT](LICENSE). Datasets used for demonstration have their respective licence terms

## Developed by

[Vishnu Prasad Pendyala](https://github.com/vishnuprasadpendyala).
