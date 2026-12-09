# Fix round 1, increment 2

- F1: add-instrument draft (`choice`, `other`) lifted into `InstrumentsCard`, passed to `AddInstrumentForm` as controlled props; reset when the form closes or the card toggles. New test `src/instruments/InstrumentsCard.design.test.tsx` (switch poster -> atlas -> poster with "Inny" and a typed name).
- F2: week heading + minutes in `StartScreen.atlas.tsx` now `RowList`/`Row` (shared atlas piece), no local className. Note: Row adds the shared row border; empty value when minutes not yet read.
- F3: `CREATE_PROFILE_LINK` removed from `src/start/copy.ts`.

## Verification
- Red-first: with `AddInstrumentForm.tsx`/`InstrumentsCard.tsx` reverted, `vitest run src/instruments/InstrumentsCard.design.test.tsx` -> 1 failed (aria-checked of "Inny" after the switch); with the fix: passes.
- `corepack pnpm exec vitest run` (full): 131 files, 1326/1326 passed (baseline 1325 + 1 new).
- `corepack pnpm typecheck` exit 0; `corepack pnpm lint` exit 0; `corepack pnpm build` ok.
- e2e (own `vite preview --port 4274`, build with test VAPID key, stopped after): `e2e/atlas` 2/2, `e2e/instruments.spec.ts` + `e2e/design-switch.spec.ts` 9/9 passed.
