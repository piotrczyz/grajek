# Fix round 1, increment 3 (F1, F2, O1)

Changes: `GrajAtlasView` gets `sectionRef` (container passes `screenRef`, F1); the ended notice renders one precomputed message, so `save-failed` leaves no padded empty box (F2); Graj and the melody check use `InstrumentPicker` from `src/atlas`, label mapped back to the `InstrumentChoice` in each view; `src/graj/InstrumentPicker.tsx` deleted (O1).

| Command | Result |
|---|---|
| `corepack pnpm exec vitest run src/graj src/melodia` | 15 files, 227/227 pass |
| red proof F1: removed `sectionRef={screenRef}` | `scrolls the ended view into view` fails (1 failed, 5 passed), restored |
| red proof F2: notice children as an array again | `shows no empty status box when saving failed` fails, restored |
| `corepack pnpm exec vitest run` (full) | 130 files, 1324/1324 pass (round-1 baseline 1319, +5 new/changed incl. earlier tests: no new failures) |
| `corepack pnpm typecheck` / `lint` | no errors |
| `VITE_VAPID_PUBLIC_KEY=test corepack pnpm build` | exit 0 |
| `E2E_PORT=4275 playwright test e2e/atlas/graj-melodia.spec.ts e2e/graj.spec.ts e2e/melodia.spec.ts` (own `vite preview` on 4275, stopped) | 9 passed |
