<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Tetris on the main page

**Plan**: context/changes/tetris-na-stronie-glownej/plan.md   **Scope**: increment 1 (phases 1-3)   **Date**: 2026-12-09
**Round**: 1   **Verdict**: APPROVED   **Findings**: 2

Diff reviewed: `origin/main...HEAD` (15 files, 909 insertions; the earlier merge of origin/main on the branch is not part of it). Code part: 12 files / ~900 lines, read directly (no evidence subagents; the logic is one pure module plus one screen).

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS (no `context/architecture/` model, gate not applicable) |
| Pattern Consistency | PASS |
| Success Criteria | PASS (3.4 e2e SKIPPED, see below) |

## Plan adherence
All six planned areas are present: `src/tetris/{game,copy,TetrisScreen,index}.ts(x)` with their tests, route `tetris` (exact match, `routeHash` generic), entry after Razem, `StartShell` block in the same wrapper as Graj/Razem, route/shell unit tests (four entries, one "wkrótce", mock of `../tetris/TetrisScreen.tsx` resolves through the `index.ts` re-export), `e2e/tetris.spec.ts`, README note. Nothing persisted, no new dependency, no canvas (ADR 0002 respected: only a per-game "Linie" counter). No out-of-plan files.

## Success criteria (run locally)
| # | Check | Result |
|---|---|---|
| 1.1/2.1/3.1 | `pnpm test` (full suite, json reporter) | PASS, 1100/1100 tests, 0 failed suites |
| 1.2/2.3/3.2 | `pnpm typecheck` | PASS |
| 2.2/3.2 | `pnpm lint` | PASS |
| 3.3 | `pnpm build` | PASS (PWA precache 15 entries) |
| 3.4 | `pnpm test:e2e e2e/tetris.spec.ts` | SKIPPED: Playwright browser not installed in this environment (not installed per rs-core §11); `e2e-skipped` guard. Spec read: its assertions are sound (state changes after ArrowLeft, Space, rotate except for the O piece, Wróć returns to the start screen). |
| 2.4, 3.5 | Manual | pending, goes to the QA brief |

Manual diff evidence: "Tetris" entry added after Razem (`src/start/entries.ts:16`); controls are `min-h-14` with `touch-action: manipulation`; board height `min(50dvh, 26rem)` so board plus three button rows should fit a phone viewport (to be confirmed on the preview).

## Findings
### F1 — Paused state has no visual cue besides the button label
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: `src/tetris/TetrisScreen.tsx:132-165`
- **Detail**: When paused (button, P, or tab hidden) the board is unchanged and only the button text switches to "Wznów". Game over has an overlay; pause does not. The plan did not ask for one.
- **Fix**: Optional: a "Pauza" overlay on the board.
- **Decision**: ACCEPT — outside the plan (no animations/extras), usability nicety only.

### F2 — e2e spec not executed in this environment
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: `e2e/tetris.spec.ts`
- **Detail**: Criterion 3.4 stays `[ ]` in Progress and change.md stays `implementing` (status moves to `implemented` only when every Automated row is `[x]`). The unit/jsdom coverage of the same flow passes. Real-browser run is left to CI / the preview check.
- **Fix**: none; run `pnpm test:e2e e2e/tetris.spec.ts` where a browser exists.
- **Decision**: ACCEPT — environment limitation (rs-core §11), soft guard `e2e-skipped`.

## Notes
- Gravity timer is an interval cleared on unmount, pause and game over; key and visibility listeners are removed on unmount; Space keyup is suppressed so a focused button does not double-fire. Verified by code and by the unmount test.
- Hard guards: none. Auth, payments, personal data, contracts untouched.
