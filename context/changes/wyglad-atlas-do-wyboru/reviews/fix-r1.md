# Fix round 1 (increment 1)

Fixes F1 and F2 of `impl-review-inc-1.md`. F3/F4/F6 ACCEPT, F5 already FIXED.

- F1: `#root` is a flex column under `html[data-design="atlas"]`; `.atlas-frame` is `flex: 1 1 auto; min-height: 0`
  (desktop: `flex: 0 1 auto`); new `AtlasStatusBar` (`src/atlas/AtlasStatusBar.tsx`, exported, README row, unit test,
  `.atlas-status-bar` in `@layer components`). Poster rules untouched (all new rules atlas-scoped).
- F2: `e2e/support/design.ts` waits (`indexedDB.databases()` has `grajek` version >= 1) before the unversioned open.

## Evidence
| Check | Command | Result |
|---|---|---|
| Red-first (F1) | atlas.css reverted to HEAD, `E2E_PORT=4174 playwright test e2e/design-switch.spec.ts -g "status strip"` | FAIL: `Expected: <= 844, Received: 867.1875` |
| Green | same spec file with the fix, own preview on 4174 | 8 passed |
| Atlas unit | `corepack pnpm exec vitest run src/atlas` | 5 files, 51 passed (incl. AtlasStatusBar, README test) |
| Full unit suite | `corepack pnpm exec vitest run` | 126 files, 1309 passed, 0 failed (baseline 1308 + 1 new; F3 flake did not recur) |
| Full e2e | `E2E_PORT=4174 playwright test` (test VAPID key build) | 43 passed (42 + new), no existing spec edited |
| typecheck / lint / build | `corepack pnpm typecheck`, `lint`, `build` | exit 0, no diagnostics |

Preview server on 4174 stopped afterwards. F2 has no deterministic test (race); the wait is covered by the 8 passing design specs.
