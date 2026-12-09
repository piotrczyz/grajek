# Orchestrator finding on increment 4 (no duplication)

The shared atlas set now has `InstrumentPicker` (`src/atlas/InstrumentPicker.tsx`, merged in from
increment 1, see `src/atlas/README.md`): `ScreenHeader` + `Lead` + `ChoiceGrid` over
`{ label, icon? }` choices, `onChoose(label)`, optional `children` after the grid.

### O1 — Local atlas instrument picker duplicates the shared one
- **Severity**: WARNING
- **Dimension**: Architecture (no duplication)
- **Decision**: FIXED (85b339f)
- **Fix**: Replace `src/dograj/atlas/InstrumentPick.tsx` with the shared `InstrumentPicker` from `src/atlas`, mapping the label
  back to the area's `InstrumentChoice` in the view or container; delete the local picker file;
  keep every role, accessible name and test id; keep the poster JSX unchanged.
