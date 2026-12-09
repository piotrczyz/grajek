# Orchestrator finding on increment 1 (shared layer), after area reviews

Increment 1 is APPROVED; this is a shared-layer addition the area increments need, owned by
increment 1 (plan: shared files change only through increment 1). Raised by the reviews of
increments 3 and 4 (impl-review-inc-3.md F3): the atlas instrument step is implemented twice,
in `src/graj/InstrumentPicker.tsx` (branch 3) and `src/dograj/atlas/InstrumentPick.tsx`
(branch 4), both `ScreenHeader` + `Lead` + `ChoiceGrid` over the instrument choices.

### O1 — Atlas set lacks an instrument picker, so two areas built their own
- **Severity**: WARNING
- **Dimension**: Architecture (no duplication)
- **Decision**: FIXED (ee0cd16)
- **Fix**: Add `InstrumentPicker` to `src/atlas/` (exported from `src/atlas/index.ts`, row in
  `src/atlas/README.md`, unit test). Props: `titleId: string`, `title: string`, `lead: string`,
  `choices: readonly { label: string; icon?: string }[]`, `onChoose: (label: string) => void`,
  optional `children?: ReactNode` rendered after the grid (e.g. a back button). It renders
  `ScreenHeader id={titleId}` + `Lead` + `ChoiceGrid` (id = label). It must not import from
  any area folder (generic choice shape). No CSS needed; scope rules as for the rest of src/atlas.
  Do not touch poster files. Areas 3 and 4 will switch to it in their own fix rounds.
