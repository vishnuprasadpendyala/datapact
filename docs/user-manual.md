# User Manual

## 1. Getting started

<details>
<summary><strong>1.1 Prerequisites and starting the application</strong></summary>

### Prerequisites

- Node.js 24 and npm 11 (tested major versions).
- MetaMask installed in a compatible browser.
- Two distinct, designated test wallet accounts: one sender and one receiver.
- A configured AgreementRegistry deployment on Local Hardhat or Ethereum Sepolia.
- Backend configuration and prepared dataset files, as explained in the README.

Complete the installation and deployment steps in the [README](../README.md) before signing in. The backend must use the network, registry address, wallet addresses and bytecode fingerprint corresponding to the intended deployment. Changing the fixed wallet roles requires a new deployment and matching configuration.

### Start the application

From the repository root, start the backend in one terminal:

```powershell
npm run dev:api
```

Open a second terminal at the repository root and start the frontend:

```powershell
npm run dev:web
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173) in the browser.

For Local Hardhat, keep the configured local node running as well. For Sepolia, the configured RPC service must be reachable.

| Network | Chain ID | Required wallet |
| --- | --- | --- |
| Local Hardhat | 31337 | Dedicated local test account |
| Ethereum Sepolia | 11155111 | Dedicated Sepolia test account |

Use test wallets only. A transaction that creates, accepts or revokes an agreement requires test-network gas. Signing an authentication message is not a blockchain transaction and does not consume gas.

Never use publicly known Hardhat test keys on a public network, or import a real-funded wallet into the demonstration environment.

</details>

<details>
<summary><strong>1.2 Choose a role and sign in</strong></summary>

1. Open DataPact and unlock MetaMask.
2. Select the configured wallet for the role you intend to use.
3. Choose **Sender** or **Receiver** on the homepage, or select **Sign in** and choose your role.
4. Select **Sign in as Sender** or **Sign in as Receiver** on the corresponding authentication page.
5. Approve the account connection if MetaMask requests it.
6. Review the DataPact authentication message and sign it.
7. Confirm that the corresponding dashboard opens.

<!-- SCREENSHOT PLACEHOLDER: assets/role-selection.png — role selection page. -->

The application verifies the wallet signature and establishes a temporary authenticated session. Selecting a role alone does not grant additional access. The wallet must match the role configured by the institution.

Do not approve an unexpected signature request. The sign-in process should request an authentication message signature, not a transfer of cryptocurrency or an agreement transaction.

</details>

<details>
<summary><strong>1.3 Switch between sender and receiver</strong></summary>

1. Select **Switch wallet / role** in the dashboard sidebar, or use **Sign out**.
2. Select the other designated account in MetaMask.
3. Check that the selected network matches the configured deployment.
4. Choose the corresponding role and sign in again.

Use separate browser profiles with their own selected test wallets if both roles need to remain signed in simultaneously.

Wallet account changes, network changes and disconnection invalidate the local session. Sessions also expire; authenticate again when prompted. A successful new login replaces the previous server session for the same wallet.

</details>

## 2. Sender — institutional user

<details>
<summary><strong>2.1 Sender dashboard and navigation</strong></summary>

After signing in with the sender wallet, the Sender dashboard opens.

<!-- SCREENSHOT PLACEHOLDER: assets/sender-dashboard.png — authenticated Sender overview. -->

| Menu | Purpose |
| --- | --- |
| Overview | View institutional repository statistics and recent records. |
|  repository | Register prepared datasets and inspect their metadata. |
| Access applications | Inspect submitted applications and their status. |
| Privacy reviews | Review pending applications. |
| Agreements | Inspect approved or withdrawn applications and manage blockchain agreements. |
| Blockchain registry | Inspect and verify the configured smart contract deployment. |
| Access records | View recorded dataset-page releases. |

Use **Refresh** to update records. Paginated tables display up to 20 records per page. Summary figures represent institutional repository records rather than live blockchain access decisions.

</details>

<details>
<summary><strong>2.2 Register   datasets</strong></summary>

1. Open **  repository**.
2. Under **Register   datasets**, inspect the available datasets.
3. If necessary, select **Refresh registration options**.
4. Select the relevant **Register:** button for the prepared dataset.
5. Confirm that the button changes to **Registered:** and the dataset appears in the catalogue.
6. Inspect its version and, where available, description, coverage, source and licence.
7. Expand **Dataset fingerprint (SHA-256)** to inspect its registered fingerprint.

<!-- SCREENSHOT PLACEHOLDER: assets/dataset-registration.png — registration options and catalogue. -->

DataPact supports three prepared dataset categories: Climate, Energy and Mobility. The active backend configuration determines whether the repository contains synthetic fixtures or selected public   datasets.

The interface does not support arbitrary file uploads or overwriting registered dataset versions. The institution prepares and configures the repository before registration.

</details>

<details>
<summary><strong>2.3 Review an access application</strong></summary>

1. Open **Privacy reviews** to inspect pending applications, or **Access applications** to inspect all application statuses.
2. Expand the relevant application record.
3. Inspect the requested dataset,   purpose and access duration.
4. Complete all five fields under **Privacy assessment**:

| Assessment field | Guidance |
| --- | --- |
| Purpose | Assess whether the intended   purpose is appropriate. |
| Data minimisation | Assess whether the requested data is necessary for that purpose. |
| Risks | Identify relevant disclosure or misuse risks. |
| Safeguards | Describe appropriate measures to limit the identified risks. |
| Rationale | Explain the reason for the institutional decision. |

5. Each assessment field must be non-empty and contain no more than 400 characters. Do not enter personal information.
6. Select **Approve** if the request should proceed, or **Reject** if it should be refused.
7. Inspect the resulting status. Select **Review history** to retrieve previously recorded assessments and decisions.

<!-- SCREENSHOT PLACEHOLDER: assets/privacy-review.png — completed privacy assessment before a decision. -->

Approval creates exact off-chain agreement terms and a cryptographic binding to the intended dataset and deployment. The access period starts at institutional approval, not receiver acceptance.

**Approval alone does not grant access.** The sender must still create the corresponding on-chain agreement and the designated receiver must accept it.

A rejection is a terminal institutional decision for that application. A receiver must submit a new request if reconsideration is required.

</details>

<details>
<summary><strong>2.4 Create a blockchain agreement</strong></summary>

1. Open **Agreements**.
2. Locate and expand the approved application.
3. Inspect the readable **Agreement terms**.
4. Under **Blockchain agreement**, select **Refresh blockchain state**.
5. Confirm that the institutional status is approved and the on-chain state is **Not created**.
6. Select **Create agreement**.
7. Review the MetaMask transaction, checking the configured network, sender account and intended contract.
8. Confirm the transaction and wait for DataPact to report confirmation.
9. Refresh the blockchain state if necessary. The on-chain state should be **Created, awaiting acceptance**.

<!-- SCREENSHOT PLACEHOLDER: assets/create-agreement.png — approved application with the Create agreement control. -->

The agreement records the agreement identifier, receiver, dataset fingerprint, terms fingerprint and expiry on-chain. The readable agreement terms and verification salt remain off-chain.

Do not publish the **Confidential exact terms** JSON, verification salt or screenshots of these values.

If the transaction remains pending, check MetaMask and, on Sepolia, the relevant Etherscan transaction. Do not resubmit until its outcome is known.

</details>

<details>
<summary><strong>2.5 Verify the blockchain registry</strong></summary>

1. Open **Blockchain registry**.
2. Inspect the configured network, registry address, bytecode fingerprint and wallet addresses.
3. Select **Verify deployment**.
4. Check for the message confirming that the bytecode and wallet roles matched at a reported block.
5. On Sepolia, use **Inspect source on Etherscan** or **Inspect lifecycle events** to inspect public blockchain evidence.

<!-- SCREENSHOT PLACEHOLDER: assets/registry-verification.png — matched deployment verification result. -->

Deployment configuration alone is not proof of on-chain state. The verification result is an observation at a particular block, not a guarantee of network finality.

If the bytecode or wallet roles do not match, stop and ask the technical operator to verify the configuration before creating or accepting agreements.

</details>

<details>
<summary><strong>2.6 Withdraw approval or revoke an agreement</strong></summary>

Institutional withdrawal and blockchain revocation are distinct operations. Either blocks subsequent protected access when observed by the backend, but neither can recall previously disclosed data.

### Withdraw institutional approval

1. Open **Access applications** or **Agreements**.
2. Expand the approved application.
3. Under **Withdrawal rationale**, enter the reason for withdrawing access.
4. Select **Withdraw approval**.
5. Check that institutional status becomes **withdrawn**.

This prevents future authorised dataset-page requests even if the existing on-chain agreement has not yet been revoked. A withdrawn application cannot be approved again.

### Revoke the on-chain agreement

1. Open **Agreements** and expand the relevant approved or withdrawn application.
2. Select **Refresh blockchain state**.
3. If an existing agreement has not been revoked, select **Revoke on-chain agreement**.
4. Review and confirm the MetaMask transaction using the sender wallet.
5. Wait for successful confirmation and refresh the blockchain state.
6. Confirm that the on-chain state is **Revoked**.

<!-- SCREENSHOT PLACEHOLDER: assets/agreement-revoked.png — revoked on-chain state. -->

Where both forms of termination are intended, withdraw the institutional approval and then revoke any existing unrevoked agreement to record the termination on-chain. An existing agreement can also be revoked before acceptance or after expiry. If creation never occurred, there is no on-chain record to revoke.

Revocation is irreversible for the same agreement ID. A new access application is needed for renewed access.

</details>

<details>
<summary><strong>2.7 Inspect access records and review history</strong></summary>

1. Open **Access records**.
2. Inspect the recorded dataset, version, receiver, page offset, row count and time information.
3. Use **Refresh** and the pagination controls to inspect additional records.
4. To inspect an individual agreement, open **Agreements**, expand the record and select **Load agreement evidence**.
5. For detailed institutional assessments, use **Review history** in the relevant application.

<!-- SCREENSHOT PLACEHOLDER: assets/access-records.png — institutional page-release records. -->

These records describe server-authorised page releases, not proof that the receiver actually read the returned data. They are maintained by the institution, not written to the blockchain. Repeated page views can contribute repeatedly to the recorded number of disclosed rows.

</details>

## 3. Receiver —   user

<details>
<summary><strong>3.1 Receiver dashboard and navigation</strong></summary>

After signing in with the receiver wallet, the Receiver dashboard opens.

<!-- SCREENSHOT PLACEHOLDER: assets/receiver-dashboard.png — authenticated Receiver overview. -->

| Menu | Purpose |
| --- | --- |
| Overview | Inspect repository availability and recent application records. |
| Explore datasets | Browse the catalogue and submit an access application. |
| My applications | Monitor submitted requests and institutional decisions. |
| My agreements | Review terms, accept agreements and request protected data. |
| Access history | Inspect permitted institutional agreement evidence. |

The pending and approved request counters on the receiver overview describe the latest application page, not necessarily every historical request. An approved application does not by itself establish effective permission.

</details>

<details>
<summary><strong>3.2 Explore datasets and request   access</strong></summary>

1. Open **Explore datasets**.
2. Browse registered datasets and inspect their metadata.
3. Under **Request   access**, select a registered dataset.
4. In **Purpose**, enter a clear, non-personal description of the intended  .
5. In **Duration (days)**, enter a whole number between 1 and 30.
6. Select **Submit request**.
7. Open **My applications** to confirm that the new application appears as pending.

<!-- SCREENSHOT PLACEHOLDER: assets/access-application.png — receiver access request form. -->

Example:

| Field | Example |
| --- | --- |
| Dataset | Energy, if registered |
| Purpose | Compare national electricity access trends for a   demonstration. |
| Duration (days) | 7 |

The purpose field supports up to 1,000 characters. Do not enter names, email addresses, identifiable   participant details or other personal information.

Submitting an application is an off-chain operation. It does not create a blockchain agreement or grant immediate dataset access.

</details>

<details>
<summary><strong>3.3 Monitor institutional decisions</strong></summary>

1. Open **My applications**.
2. Select **Refresh** to obtain the latest records.
3. Use the status filters and expand the application you want to inspect.

| Institutional status | Meaning |
| --- | --- |
| Pending | Awaiting institutional review. |
| Approved | Institution has approved access terms; blockchain creation, acceptance and effective verification are still required. |
| Rejected | Institution has refused the request. |
| Withdrawn | Institution has terminated its approval. |

Filters apply to the currently loaded page. Use the pagination controls to inspect older records.

If approved, open **My agreements** to continue. If rejected or withdrawn, contact the sender through your existing   contact if clarification is needed.

</details>

<details>
<summary><strong>3.4 Review and accept an agreement</strong></summary>

1. Open **My agreements** and expand the approved application.
2. Review **Agreement terms**, including the dataset version, fingerprints, receiver wallet,   purpose, access conditions and expiry.
3. Select **Refresh blockchain state**.
4. Confirm the state is **Created, awaiting acceptance** and that no fingerprint mismatch is reported.
5. If you agree to the exact terms, select **I have reviewed and accept the exact agreement terms.**
6. Select **Accept agreement**.
7. Check the receiver wallet, network and intended transaction in MetaMask.
8. Confirm the transaction and wait for confirmation.
9. Refresh blockchain state and check that it reports **Accepted**.

<!-- SCREENSHOT PLACEHOLDER: assets/accept-agreement.png — agreement acceptance controls. -->

If the on-chain state is **Not created**, wait for the sender to create the agreement. If it is expired, revoked or the institutional approval has been withdrawn, it cannot be accepted through the application.

Legacy unsalted approvals cannot be newly created or accepted through the interface. An existing accepted legacy agreement may remain usable only while all effective permission conditions remain valid. Submit a new request for new salted terms.

Do not publish confidential agreement JSON or verification salts.

</details>

<details>
<summary><strong>3.5 Check effective permission and view a dataset</strong></summary>

1. In **My agreements**, expand the accepted application.
2. Select **Check effective permission**.
3. If access is permitted at that point in time, use the protected dataset viewer.
4. Select **View first page**.
5. Use **Next** or **Previous** to browse the dataset in bounded pages of at most 20 rows.
6. Select **Clear view** when you no longer need the displayed page.
7. Sign out when finished.

<!-- SCREENSHOT PLACEHOLDER: assets/protected-dataset.png — authorised bounded dataset page using demonstration data. -->

The backend evaluates permission again for every page request. A previous successful permission check or page response is not a reusable grant.

Access requires a current authenticated receiver session, a valid institutional approval, matching application and dataset commitments, a matching configured registry, an accepted and unrevoked agreement, and an unexpired access period. If required blockchain verification or release recording fails, the backend does not authorise disclosure.

The viewer is read-only and has no bulk download control. Read-only display does not prevent screenshots or copying. Respect the agreed conditions and the source dataset licence.

</details>

<details>
<summary><strong>3.6 Expiry, withdrawal, revocation and access history</strong></summary>

Select **Refresh blockchain state** and check institutional approval independently of the blockchain state.

| On-chain state | Meaning |
| --- | --- |
| Not checked | No current inspection result is available. |
| Not created | No matching agreement record was found in the inspection. |
| Created, awaiting acceptance | Agreement exists but is not yet accepted. |
| Accepted | Receiver acceptance is recorded; effective access still requires all backend conditions. |
| Expired | The agreement has reached its expiry boundary. |
| Revoked | Sender has revoked the agreement. |

The expiry duration starts at institutional approval. Expiry or a local session change clears the relevant viewer state; withdrawal and revocation block future authorised requests, not copies already disclosed.

To view institutional evidence, open **Access history**, expand the relevant application and select **Load agreement evidence**. The evidence includes recorded decisions and page-release metadata, not raw dataset rows or confidential institutional assessments.

</details>

## 4. Shared features

<details>
<summary><strong>4.1 Inspect blockchain transaction history</strong></summary>

1. Expand an approved or withdrawn agreement in the relevant Agreements page.
2. Under **Blockchain transaction history**, select **Search near approval** to locate events around the approval time, or **Latest events** for recent activity.
3. Inspect the returned block range, event names and transaction identifiers.
4. Use **Search earlier blocks**, **Search later blocks**, or enter a known **End block** and select **Search block window**.
5. On Sepolia, inspect relevant transaction or registry event links on Etherscan.

<!-- SCREENSHOT PLACEHOLDER: assets/agreement-lifecycle.png — agreement event history with relevant events visible. -->

| Event | Meaning |
| --- | --- |
| AgreementCreated | Sender created the agreement. |
| AgreementAccepted | Designated receiver accepted it. |
| AgreementRevoked | Sender revoked it. |

Each query covers at most 2,000 blocks. A window with no events does not prove that no events exist elsewhere in the history. Provider limitations may prevent historical lookup. The event results are blockchain observations, not proof of finality or of actual dataset use.

</details>

<details>
<summary><strong>4.2   and insights</strong></summary>

1. Select **  & insights** from the site navigation.
2. Search publications by title, author or keyword.
3. Filter by topic and sort by curated order, newest first or oldest first.
4. Select **Read original publication** to open the source.
5. Use **Reset filters** to restore the complete curated list.

This public page is accessible without signing in. It provides selected supporting literature rather than live scholarly database search.

Public dataset source and licence links are also available in the authenticated catalogue where corresponding metadata exists.

</details>

<details>
<summary><strong>4.3 Appearance and navigation</strong></summary>

- Select the moon or sun control in the header to switch between light and dark appearance.
- Use dashboard sidebar links to move between role-specific pages.
- Use refresh and pagination controls to inspect records.
- Select **Sign out** to end your local session.

Appearance preference is independent of authentication and is retained in browser storage when permitted. Selecting a theme does not change access permissions.

</details>

## 5. Troubleshooting and responsible usage

<details>
<summary><strong>5.1 Common problems and solutions</strong></summary>

| Problem | Suggested action |
| --- | --- |
| Authentication denied | Check that the backend is running, MetaMask is unlocked, the correct wallet is selected, and the wallet address matches the configured role. Request a fresh authentication challenge. |
| Wallet or network changed | Sign out or return to the sign-in page and authenticate with the intended wallet and network. |
| Too many authentication attempts (HTTP 429) | Wait before requesting another challenge. |
| No registered datasets | Ask the sender to register the prepared datasets. |
| Cannot submit an application | Select a registered dataset, provide a non-empty purpose and enter an integer duration of 1–30 days. |
| Cannot create an agreement | Check for institutional approval, an unexpired new salted agreement, matching deployment and correct sender wallet. Inspect existing chain state first. |
| Cannot accept an agreement | Check that the sender created it, the terms match, the institutional approval is valid, the agreement has not expired or been revoked, and the correct receiver wallet is selected. |
| Insufficient test ETH | Check the selected test account's balance on the configured network. Use only appropriate test-network funds. |
| Transaction pending or cancelled | Inspect the wallet and transaction status. Do not submit a replacement until the transaction outcome is understood. |
| HTTP 400 — invalid request | Recheck the relevant form or page input. |
| HTTP 401 — invalid or expired session | Sign in again with the designated wallet. |
| HTTP 403 — access denied | Inspect approval, binding, expiry, wallet and on-chain agreement status. Contact the institution if the problem persists. |
| HTTP 409 — conflict | Refresh records and verify existing registration, review or deployment configuration before retrying. |
| HTTP 503 — verification unavailable | Confirm that the configured blockchain network or RPC provider is reachable. Retry only after verification is restored. Access remains blocked. |
| No events in the selected window | Search other relevant block windows or the verified registry's explorer on Sepolia. |

For setup-related issues, verify the configuration using the [README](../README.md). Do not reset the private repository, redeploy an existing registry or delete stored evidence merely to troubleshoot a temporary failure.

</details>
