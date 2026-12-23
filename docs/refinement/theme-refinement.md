# Final appearance refinement

- Replace ivory surfaces with white and neutral grey in the light theme.
- Add a navy/teal dark theme using shared tokens for the existing interface,
  including navigation, forms, tables, agreement records and status messages.
- Add an accessible sun/moon icon button in the site header. The button's
  accessible name describes the next action. The default is light mode.
- Store only the light/dark preference in localStorage. If browser storage
  is blocked, the switch still works for the current page.
- Keep wallet authentication, access enforcement, records, smart contract,
  database schema and dependency versions unchanged.

Verification: standalone preference assertions and selected palette text
contrast checks passed in the patch workspace. Full build and browser
appearance checks remain to be run on the target machine.

Manual review:
- [ ] Check the sun/moon icon, keyboard operation and persistent preference
  across refresh, navigation, sign-in and sign-out.
- [ ] Inspect all public pages and both dashboards in both themes.
- [ ] Check form inputs, status text, errors, agreement evidence and data
  tables on desktop and narrow screens, without modifying permissions.
- [ ] Run the complete regression suite (expected 83 tests).

This patch addresses appearance only. Other final technical review
corrections and Sepolia lifecycle verification remain separate.
