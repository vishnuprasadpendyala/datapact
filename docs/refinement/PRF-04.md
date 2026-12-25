# PRF-04 — Final product polish

## Scope

- Refine public-facing wording and dataset provenance presentation.
  Preserve accurate distinction between real public datasets and synthetic
  test fixtures, as well as research scope and access-control limitations.
- Expand the Research & insights bibliography to five real publications.
  Add publication type, topic, multi-word search, year sorting, clear filters
  and original source links. This is a local curated collection, not a live
  scholarly search service.
- Improve narrow-screen dashboard layout, readable records, keyboard
  focus after in-app navigation, focusable horizontally scrollable tables,
  and touch controls.
- Configure Vite 7 to separate the existing ethers module into a wallet
  chunk. Verify emitted chunk sizes on the target machine; no warning
  threshold was changed and no performance improvement is asserted yet.
- Update README, user manual and test instructions.

No backend, database schema, contract, wallet authorisation, API or
dependency change. Final Sepolia validation is deferred until the end of
the refinement.

## Publication sources

- Wüst & Gervais (2018): https://doi.org/10.1109/CVCBT.2018.00011
- Liu et al. (2018), preprint: https://arxiv.org/abs/1804.10645
- Wilkinson et al. (2016): https://doi.org/10.1038/sdata.2016.18
- Melara et al. (2015): https://www.usenix.org/conference/usenixsecurity15/technical-sessions/presentation/melara
- Zyskind, Nathan & Pentland (2015), preprint: https://arxiv.org/abs/1506.03471

## Verification checklist

- [x] Build and run all regression suites (79 automated tests passed on 23 December 2026).
- [x] Verify emitted production chunk sizes and review any warnings. Application: 252.96 kB, wallet: 256.26 kB; no chunk-size warning.
- [ ] Check publication links, filters, sorting, reset and no-result state on final revision. Reviewer reported successful search, sort, reset and no-result state on PRF-04.
- [ ] Inspect public pages and both dashboards at desktop, tablet and
  mobile widths; check keyboard navigation and focused table scrolling.
- [ ] Verify actual configured public dataset metadata and keep test
  fixtures correctly labelled.
- [ ] Verify final Sender/Receiver wallet flows, agreement lifecycle,
  permission denial after revocation and recorded evidence on Sepolia.
- [ ] Record the final revision and evidence separately from Sprint 2's
  historical measurements.

The bibliography and presentation changes do not revise prior evaluation
results or establish production readiness.
