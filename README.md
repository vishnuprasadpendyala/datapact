# DataPact

Blockchain-Based Research Data Access Management

## Overview

DataPact is a research prototype for controlled research data access
using institutional approval and Ethereum smart contracts.

## Technology stack

- React and TypeScript
- Express and SQLite
- Solidity and Hardhat
- Ethereum Sepolia
- MetaMask

## Installation

    npm ci

Use Node.js 24 and npm 11 (the tested major versions). Keep wallet
credentials and RPC credentials outside Git. For a first local run,
start a dedicated Hardhat test chain in terminal 1:

    npm run node -w blockchain

Use two distinct public test-wallet addresses printed by that node.
Never import real-funded wallets or use Hardhat test keys on a public
network. In terminal 2 (repository root), prepare deployment inputs:

```powershell
Copy-Item blockchain/parameters.example.json blockchain/parameters.json
# Edit parameters.json with the two public local test addresses.
npm run deploy -w blockchain -- --parameters parameters.json
```

Record the registry address returned by Ignition. Calculate the expected
runtime bytecode fingerprint from the intended local deployment:

```powershell
$registry = "REPLACE_WITH_DEPLOYED_ADDRESS"
if ($registry -notmatch '^0x[0-9a-fA-F]{40}$') { throw 'Set the deployed registry address' }
$code = (Invoke-RestMethod -Uri "http://127.0.0.1:8545" -Method Post `
    -ContentType "application/json" -Body (@{
      jsonrpc = '2.0'; id = 1; method = 'eth_getCode'; params = @($registry, 'latest')
    } | ConvertTo-Json -Compress)).result
if ($code -notmatch '^0x(?:[0-9a-fA-F]{2})+$') { throw 'Registry bytecode unavailable' }
node -e "console.log('0x'+require('node:crypto').createHash('sha256').update(process.argv[1].toLowerCase()).digest('hex'))" $code
```

Copy backend/.env.example to backend/.env **only if .env does not already
exist**. Set RPC_URL=http://127.0.0.1:8545, CHAIN_ID=31337,
CONTRACT_ADDRESS, SENDER_ADDRESS, RECEIVER_ADDRESS, CONTRACT_CODE_HASH
(the computed value), and FRONTEND_ORIGIN=http://127.0.0.1:5173.
Use MetaMask on local chain 31337 with the two dedicated local test
accounts. Since the chain is disposable, use a separate store if the
deployment changes.

For new synthetic demonstrations, `npm run generate:demo -w backend`
creates three 45-row fixtures and prints a unique fixture directory.
Set DATASET_MODE=synthetic and FIXTURE_DIR to that directory, plus a
NEW STORAGE_DIR under backend/storage/private. Bundled small fixtures
are for tests. The random generator does not reproduce the historical
experiment's exact fingerprint.

For real public datasets, follow [PRF-01](docs/refinement/PRF-01.md).
Do not overwrite existing public or synthetic stores. For Sepolia,
follow [PBI-07](docs/sprint-2/pbi-07.md); reuse the reviewed existing
deployment if available rather than redeploying. Use only test ETH.

## Run locally

Start the backend:

    npm run dev:api

In a separate terminal, start the frontend:

    npm run dev:web

Open http://127.0.0.1:5173. Choose Sender or Receiver and authenticate
with the matching configured wallet. Use Switch wallet / role to end
the current session before changing accounts. Research & insights is a
curated bibliography with links to the original publications. Use the moon/sun
button in the header to change appearance; the preference is stored locally
in the browser independently of authentication.

## Testing

    npm run build
    npm test
    npm run test -w blockchain
    npx --no-install vitest run frontend/src/session.test.ts frontend/src/commitment.test.ts frontend/src/workspace-routes.test.ts frontend/src/research.test.ts frontend/src/theme.test.ts frontend/src/event-window.test.ts
    npx --no-install tsc --noEmit -p blockchain/tsconfig.json

## Documentation

Implementation, deployment and evaluation evidence are available
under docs/sprint-2/. See [architecture](docs/architecture.md),
[user manual](docs/user-manual.md), [review corrections](docs/refinement/review-corrections.md),
and [final product polish](docs/refinement/PRF-04.md).

## Licence

See LICENSE.
