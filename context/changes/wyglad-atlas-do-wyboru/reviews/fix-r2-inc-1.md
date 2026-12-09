# Fix round 2, increment 1 (finding O1)

Added `src/atlas/InstrumentPicker.tsx` (ScreenHeader id=titleId + Lead + ChoiceGrid, id = label, children after the grid; no area imports), exported with `InstrumentPickerChoice` from `src/atlas/index.ts`, README catalogue row, unit test `src/atlas/InstrumentPicker.test.tsx` (3 tests). No poster files touched.

- `corepack pnpm vitest run src/atlas`: 6 files, 54 tests passed (README row test included).
- Red-first: with `index.ts` reverted, `InstrumentPicker.test.tsx` fails (3 failed); with the export, passes.
- `corepack pnpm test` (full, once): 1312 passed, 0 failed (no new failures).
- `corepack pnpm typecheck`: exit 0. `corepack pnpm lint`: exit 0. `corepack pnpm build`: exit 0.
- e2e not run: no route or page change.
