# Fix round 1, increment 4 (O1)

O1: atlas Dograj instrument step now uses the shared `InstrumentPicker` from `src/atlas` (back button as children, `<section aria-labelledby="dograj-title">` kept in `DograjScreen.atlas.tsx`, label mapped back to `InstrumentChoice`); `src/dograj/atlas/InstrumentPick.tsx` deleted. Poster JSX untouched.

- `corepack pnpm exec tsc -b`: clean (no output).
- `corepack pnpm exec eslint src/dograj`: clean (no output).
- `corepack pnpm test`: 1318 passed (1318).
- `corepack pnpm build`: ok (dist generated).
- e2e (own `vite preview` on 4276, stopped after): `E2E_PORT=4276 playwright test e2e/atlas/dograj.spec.ts e2e/dograj.spec.ts` -> 3 passed (both atlas specs pick the instrument through this step).
- No test was added or changed (pure refactor, existing specs cover the step), so no red-first proof.
