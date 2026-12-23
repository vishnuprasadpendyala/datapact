# PBI-07 — Ethereum Sepolia deployment and verification

## Prerequisites and secret handling

Complete PBI-06 first. Use dedicated synthetic demonstration wallets on **Sepolia only**, not mainnet or wallets containing real assets. Obtain test ETH through a reputable Sepolia faucet; never provide a seed phrase. Both wallets need enough test ETH for their intended transactions. Keep the sender deployment private key, Infura project credentials and Etherscan API key outside Git; never paste them into a chat, a PR, a command history or evidence. The existing toolbox includes Hardhat verification; no dependency upgrades are required. The Hardhat config now pins Sepolia chain ID and adds Etherscan configuration. The existing Solidity contract and Ignition module are unchanged.

From the repository root:

```powershell
Set-Location blockchain
Copy-Item parameters.example.json parameters.json
# Edit parameters.json locally: public sender and receiver addresses only.
# The exact path blockchain/parameters.json is already ignored by Git.
# Confirm the installed commands and options before deployment:
npx --no-install hardhat ignition deploy --help
npx --no-install hardhat verify etherscan --help
# Enter secrets interactively into Hardhat's encrypted keystore, if supported by the installed toolbox:
npx --no-install hardhat keystore set SEPOLIA_RPC_URL
npx --no-install hardhat keystore set SENDER_PRIVATE_KEY
npx --no-install hardhat keystore set ETHERSCAN_API_KEY
```

If keystore is unavailable, supply the values via a private process-scoped environment using a secure prompt, not plaintext arguments. For read-only scripts, the keystore is not read automatically; use a process-scoped `SEPOLIA_RPC_URL` separately. On PowerShell, a secure prompt can be converted locally to the required environment variable as follows (do not print it):

```powershell
$secret = Read-Host 'Infura Sepolia HTTPS RPC URL' -AsSecureString
$env:SEPOLIA_RPC_URL = [System.Net.NetworkCredential]::new('', $secret).Password
Remove-Variable secret
```

Set `$sender` and `$receiver` to the public addresses in `parameters.json`. Verify addresses and balances:

```powershell
node scripts/sepolia-evidence.mjs preflight $sender $receiver
```

Confirm the sender key corresponds to the intended sender wallet and that the RPC really returns Sepolia chain ID 11155111. Stop on mismatch. The deploy operation spends test ETH. Execute it once for a distinct experiment deployment; preserve the Ignition journal, and investigate errors rather than blindly redeploying.

```powershell
npx --no-install hardhat ignition deploy ignition/modules/AgreementRegistry.ts --network sepolia --parameters parameters.json --deployment-id datapact-sepolia-sprint2
```

Record the actual registry address and contract creation transaction hash from Ignition and independently on Sepolia Etherscan. Then set `$registry` and `$deployTx` to these public values. Verify source with the same compiler/build profile used for deployment (Ignition normally uses production):

```powershell
npx --no-install hardhat verify etherscan --network sepolia $registry $sender $receiver
node scripts/sepolia-evidence.mjs deployment $registry $sender $receiver $deployTx
```

Check the deployed source on Etherscan (`https://sepolia.etherscan.io/address/<registry>#code`). Compare verified source and compiler settings with the reviewed source, including constructor roles. Save the actual command output after success, with source, compiler-generated ABI, compiler/build metadata, Ignition references and receipts to a controlled evidence directory outside Git. The evidence utility checks registry roles and computes SHA-256 of lower-case hexadecimal **runtime bytecode including `0x`**, matching backend configuration; it does not independently prove source equivalence. Do not trust a hash from an unverified deployment. If verification fails, record the failure and resolve it before using the registry.

## Local application configuration

Keep frontend and backend on localhost. Use an entirely fresh synthetic repository for this deployment: generate private synthetic fixtures (`npm run generate:demo -w backend` from root) and set new paths under backend/storage/private. Back up the existing demo; never reuse an old approval tied to another deployment. In backend/.env set `RPC_URL` to Infura Sepolia, `CHAIN_ID=11155111`, `CONTRACT_ADDRESS`, `SENDER_ADDRESS`, `RECEIVER_ADDRESS` and `CONTRACT_CODE_HASH` from independently checked deployment output. Preserve localhost FRONTEND_ORIGIN. The React app obtains deployment references from authenticated `/api/config`; do not commit a second hardcoded address. Set MetaMask to Sepolia. Sign in, register synthetic data, approve an application and create the agreement using the sender; sign in as receiver, inspect and accept; view protected rows; then revoke as sender and test denial of a subsequent receiver request. Capture the three transaction hashes and agreement ID. Do not record tokens or private terms in public evidence.

```powershell
# From blockchain, variables contain only public IDs/hashes/addresses:
node scripts/sepolia-evidence.mjs lifecycle $registry $sender $receiver $agreementId $createTx $acceptTx $revokeTx
```

The utility verifies the same agreement ID, ordered successful lifecycle transactions, actors, call data, event fields, and matching current state at the selected block. Independently inspect each explorer URL, decoded input and event, source verification and block timestamp. Compare dataset and terms fingerprints only with legitimately available exact off-chain synthetic artefacts using SHA-256. Inspect public data for readable research purposes, assessments or CSV contents; record any unexpected exposure. Wallets and fingerprints remain public/linkable. Do not present an agreement event as evidence that data was read or that terms were understood. Record transaction fees in testnet wei; not a mainnet cost estimate.

Finally sign out and remove process-scoped secrets (`Remove-Item Env:SEPOLIA_RPC_URL -ErrorAction SilentlyContinue` and any private key/API key variables used). Keep the encrypted keystore protected. The Git ignored deployment journal is not automatically public evidence; archive privately and selectively publish reviewed references/ABI/source. Verify `git status` before commit.

References: Hardhat 3 verification guide https://hardhat.org/docs/guides/smart-contract-verification ; configuration values https://hardhat.org/docs/guides/configuration-variables . Confirm installed command syntax using help. Traceability: PBI-07, F06/F09/F10, A13/A22 (original definitions pending), AM01 and AM04.
