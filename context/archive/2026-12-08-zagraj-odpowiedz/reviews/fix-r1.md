# Fix round 1

Finding fixed: F1 (game off/on within one bar showed the wrong turn prompt).
Fix: `engine.setGame` marks the turn stale (`turnStale`), so the next scheduled step reports its turn again (`src/graj/audio/engine.ts`).
Test: `engine.test.ts`, "reports the turn again after the game is toggled off and on within one bar".

## Verification
- Red-first: with `engine.ts` reverted to HEAD, `pnpm exec vitest run src/graj/audio/engine.test.ts` -> `Tests  1 failed | 14 passed (15)`.
- With the fix: same command -> `Tests  15 passed (15)`.
- Full suite `pnpm exec vitest run` -> `Test Files  80 passed (80)`, `Tests  869 passed (869)` (baseline 868 + the new test, no new failures).
- `pnpm lint` exit 0; `pnpm typecheck` exit 0; `pnpm build` exit 0.
