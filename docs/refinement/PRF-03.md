# PRF-03 — Separate Sender and Receiver workspaces

## Scope

- Provide distinct role selection and wallet sign-in screens, using Sender
  and Receiver throughout the navigation.
- Keep the Sender dashboard, including its registry, reviews and access records.
- Add a Receiver dashboard with catalogue, applications, agreements and access
  history. Agreement terms, lifecycle verification and the protected dataset
  viewer remain together on My agreements.
- Display the authenticated wallet and its network. A wallet or network change
  invalidates the session. The switch control clears the current session and
  returns to role selection; the user selects the other wallet in MetaMask.
- Keep existing receiver links at /agreements and /repository functional.

The backend, contract, database schema, dependencies and authentication
protocol are unchanged. Existing role-scoped API routes remain the authority
for access. Dashboard counts for receiver applications describe only the latest
page, not all records or effective access decisions.

## Verification

Recorded PRF-03 baseline: commit 9363916, 23 December 2026. Build and
TypeScript checks passed; 75 automated tests passed (55 backend, 12
contract, 8 frontend including all four workspace routing tests).
A subsequent reviewer reported a complete Sender/Receiver workflow on a
local simulated wallet, not real MetaMask. The following manual items
remain to be confirmed on the final revision:

- [ ] Sender and Receiver can reach their own sign-in screens.
- [ ] Sender wallet cannot enter the Receiver dashboard and vice versa.
- [ ] Dashboard links open the appropriate views; existing links still work.
- [ ] Switching wallets clears previously displayed session data; sign in with
  the other role and inspect its workspace.
- [ ] Wallet/network details and sign-out controls remain visible on narrow screens.
- [ ] Receiver access history displays only the receiver's own records.
- [ ] Final end-to-end Sepolia validation after all refinement tasks.

For simultaneous role sessions use separate browser profiles with the respective
wallets selected, not two tabs sharing the same wallet selection.
