# PBI-05 — Protected read-only dataset viewer

The API is `GET /api/datasets/:dataset/agreements/:id/rows?offset=0` with the existing receiver bearer session. It returns JSON rows (not a CSV file), a fixed maximum of 20 rows, and a next offset or null. No download route is added. Every page uses the existing permission service and the exact verified bytes; the SQLite release row is written before the response, synchronously. A failed release insert denies the response. A release record means the backend authorised and attempted disclosure, not proof of receipt or reading. A page may be empty. No-store is not DRM; browser state, developer tools, screenshots, copied information and external logs cannot be recalled. The UI clears the displayed page on new requests, denial, clear, expiry or session unmount; it cannot detect every remote revocation until a new request. Server clock and trusted RPC assumptions remain. Public fixtures are for tests only; use generated private synthetic fixtures for evaluation.

## Verification

- From repository root: `npm ci`, `npm run build`, `npm test`.
- On a fresh synthetic store, sign in as sender, register a dataset, approve an application and create its agreement. Receiver accepts and opens the viewer. Test successive pages, direct unauthenticated requests, wrong dataset, withdrawal, revocation and expiry. Inspect only the synthetic release metadata in SQLite. Retain the prior displayed synthetic rows to demonstrate the limits of termination.
- Use the existing `npm run generate:demo -w backend` to generate new private fixtures; configure a new STORAGE_DIR and matching FIXTURE_DIR under private storage before launching. Never replace existing experiment data.
- Back up existing synthetic SQLite storage before first start. The existing stage-5 schema creates the releases table without changing user_version. No new dependency or contract change.

Traceability: PBI-05 / AM02; F07–F10 and A10, A12–A21, A23 as referenced by the approved issue. Individual A definitions are not provided; do not mark them passed solely from this mapping.
