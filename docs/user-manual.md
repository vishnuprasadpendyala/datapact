# DataPact — user manual

## Setup

Follow the repository README and PRF-01 for local configuration and public
datasets; use PBI-07 for Sepolia. Retain existing private stores and
configuration. Use designated test wallets only. The application is an
academic research prototype, not a production hosting service.

## Sender

1. Choose Sender on the homepage or Sign in page and authenticate with your configured sender wallet.
2. Open Research repository and register the prepared datasets.
3. When a receiver submits a request, open Access applications (all decisions) or Privacy
   reviews (pending requests only). Record the assessment without personal information.
4. Approve an eligible request. New approvals include a random confidential
   salt in the exact off-chain terms. Do not copy the full terms or salt into
   shared screenshots, public repositories or explorer notes.
5. Open Agreements, expand the approved request, refresh blockchain state
   and create the agreement with MetaMask. Confirm the transaction before
   leaving the page.
6. To terminate, withdraw institutional approval and/or revoke on-chain.
   Withdrawal blocks backend access immediately; complete the public record
   by revoking any existing unrevoked agreement. Expired agreements can also
   be revoked. A withdrawn request cannot be approved again.
7. Access records displays institutional disclosure metadata.

## Receiver

1. Choose Receiver on the homepage or Sign in page and authenticate with your configured receiver wallet. Open Explore datasets.
2. Choose a registered dataset and submit a non-personal research purpose
   and duration.
3. Open My agreements. After approval, inspect the readable terms, refresh
   blockchain state, acknowledge matching terms and accept in MetaMask.
4. Check effective permission or read the first page. Navigate by pages.
   Permission is checked again for each page, and the display clears on
   expiry or session changes.
5. Sign out when finished. Do not share session tokens or wallet secrets.

## Research & insights

Browse the selected literature without signing in. Search by title, author,
topic or publication year; filter by topic or sort by year. The source links
open the publishers’ or preprint servers’ original pages. Relevance notes
compare the work to DataPact without implying endorsement or implementation
of the cited systems.

For registered datasets, the catalogue shows available coverage, source,
licence, version and SHA-256 fingerprint. The source links are independent
of DataPact’s protected viewer; public data remains public at its source.

## Appearance

Use the moon button in the site header to switch from the default white
light theme to dark mode. Use the sun button to return to light mode.
The preference applies to public pages and both dashboards and survives
page refreshes when local browser storage is permitted. The setting does
not affect wallet sessions, access permissions or application records.

## Switching roles

The Sender and Receiver dashboards have separate entry points and navigation.
Use Switch wallet / role, select the other account in MetaMask, choose the
matching role and sign in. The server verifies the role; choosing a dashboard
does not assign permissions. Wallet or network changes invalidate the session.
For simultaneous Sender and Receiver sessions, use separate browser profiles
with their own selected test wallets.

## Evidence and troubleshooting

Expand an agreement or use the Receiver Access history page and choose Load agreement evidence to inspect
institutional decisions and bounded release metadata without data rows.
The blockchain state is checked when an agreement card opens; refresh
again before taking action if needed. Choose Search near approval to find
events around the approval timestamp, or Latest events for recent activity.
Use earlier/later windows or a known end block to inspect other ranges.
Each query covers at most 2,000 blocks. The approval-time search is a
starting hint, not a complete historical archive. Old logs can be recovered
after a refresh without storing client transaction references or secrets.
Provider history/range limits can prevent lookup; use the verified
registry's explorer and public agreement ID as a fallback. A range with
no events is not a statement about all history.

HTTP 403 means the request was not authorised; HTTP 503 means blockchain
verification was unavailable and no data was released. HTTP 401 requires
a new valid session. If the wallet changed, authenticate again. Do not
retry transactions until their outcome is known.

Legacy unsalted approvals retain their original bytes for historical
verification and revocation. New creation and acceptance of those terms
are disabled in the application interface; existing accepted legacy
agreements still undergo the original permission checks until termination.
Use a new request for new salted terms. Nothing can retroactively hide an
old public commitment. The underlying contract does not enforce the salt
format and is intentionally unchanged.
