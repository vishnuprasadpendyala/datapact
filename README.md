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

Configure backend/.env using backend/.env.example as a reference.
Keep wallet credentials and RPC credentials outside Git.

## Run locally

Start the backend:

    npm run dev:api

In a separate terminal, start the frontend:

    npm run dev:web

Open http://127.0.0.1:5173.

## Testing

    npm run build
    npm test
    npm run test -w blockchain
    npx --no-install vitest run frontend/src/session.test.ts

## Documentation

Implementation, deployment and evaluation evidence are available
under docs/sprint-2/.

## Licence

See LICENSE.
