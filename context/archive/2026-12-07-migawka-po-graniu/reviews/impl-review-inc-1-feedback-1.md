<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Snapshot after playing (rules only), feedback cycle 1

**Plan**: context/changes/migawka-po-graniu/plan.md   **Scope**: increment 1, feedback 1 (`reviews/feedback-inc-1-1.md`)   **Date**: 2026-12-08
**Round**: 1   **Verdict**: APPROVED   **Findings**: 3

Feedback: "popraw konflikty" (fix the merge conflicts). Review target: merge commit `f460618` (`chore(migawka-po-graniu): merge main`, parents `1bb1797` and `origin/main` `3878eac`), which resolved the conflicts in `src/graj/**` and `e2e/graj.spec.ts`. Diff taken against `origin/main` (`git diff origin/main...HEAD`; the PR is retargeted to main). Code is above the evidence-subagent threshold only because the diff carries the whole increment; the review concerned the merge resolution, which was read directly with `git show --cc f460618` (about 10 hunks in 8 files), so no subagents were run.

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS |
| Pattern Consistency | PASS |
| Success Criteria | PASS (e2e SKIPPED, see guards) |

## Success criteria run
| Check | Command | Result |
|---|---|---|
| Unit, full suite (1.1, 2.1, 3.1, 3.2, 4.1, 4.2) | `pnpm vitest run --reporter=json` | PASS, 1023/1023 tests, 0 failed suites |
| Typecheck (1.2, 2.2, 3.3, 4.2) | `pnpm typecheck` (`tsc -b`) | PASS, exit 0 |
| Lint (1.2, 2.2, 3.3, 4.2) | `pnpm lint` | PASS, exit 0 |
| Build (4.2) | `pnpm build` | PASS, exit 0 |
| E2E (4.3) | `pnpm test:e2e e2e/graj.spec.ts` (run twice) | SKIPPED: `browserType.launch: Executable doesn't exist at ~/.cache/ms-playwright/chromium_headless_shell-1248/...` (installed build is 1228); 6 specs fail at launch, none at an assertion. `e2e-skipped` guard. |
| Conflict markers | `grep -rnE '^(<<<<<<<\|>>>>>>>)' src e2e context README.md` | none |
| 4.4-4.6 Manual | real phone, real instrument, greyscale | pending (manual-pending) |

Architecture gate: `context/architecture/model.c4` does not exist; not applicable.

## What the merge had to preserve, checked against the resolution
- **Answer game (zagraj-odpowiedz).** `GrajState.game` (`{on, turn}`), the `Turn` import, the engine's `turnListeners` / `lastTurn` and the sequencer's `setGame`, `random` and lead-phrase layer are all present next to this increment's `snapshot` field and `SnapshotCard` (`src/graj/session.ts`, `src/graj/music/sequencer.ts`, `src/graj/audio/engine.ts`). Both fixtures (`GrajScreen.test.tsx` `baseState`) carry `game` and `snapshot`. The `answer game layer` sequencer tests and the engine turn tests are intact and pass.
- **Hints (podpowiedz-dzwiekow-do-akordu).** `chordHint` import and `src/graj/hints/**` kept; `GrajScreen.tsx` diff against main adds only the `SnapshotCard` and the wider ended layout. The e2e hints spec and the answer-game spec are kept beside the two new snapshot specs, and `playAndStop` is shared by the snapshot specs only.
- **`createSequencer(initial, piece, random, startStep)`.** The only two callers are `engine.ts:88` (`createSequencer(initial, options.piece, undefined, options.startStep ?? 0)`, so the default `Math.random` still applies and the game behaves as in main) and the migrated sequencer test (`createSequencer(settings, DEFAULT_PIECE, undefined, 8 * 3)`); no other caller passes `startStep` positionally (`grep createSequencer src`). The game tests pass `random` as the third argument and stay valid.
- **Snapshot work.** The session still builds the snapshot before its single `put` (`buildAndSave`, previous-session lookup started at session start, collector guarded), the tempo trail, `onFrame` wiring, `pitchClassName` / `midiNoteName` in `theory.ts` and the store changes are unchanged by the merge. Session tests keep the `buildSnapshot` / `createNoteCollector` spies and the `begin(given = instrument)` helper (a parameter shadowing the setup's `instrument` was resolved correctly: `instrument: given`).

## Findings
### F1 — Merge resolution preserves both sides
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: commit `f460618`; `src/graj/session.ts`, `src/graj/audio/engine.ts`, `src/graj/music/sequencer.ts`, `e2e/graj.spec.ts`
- **Detail**: Feedback "popraw konflikty": the conflicts are resolved, no markers remain, the branch contains `origin/main` (`git merge-base --is-ancestor origin/main HEAD`), and all checks above pass. The changed `createSequencer` signature is consistently updated in code and tests.
- **Fix**: none.
- **Decision**: DISMISS — the feedback is satisfied; nothing left to change.

### F2 — The PR diff against main carries the Together screen and the start-screen route
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Scope Discipline
- **Location**: `src/together/**`, `src/start/**`, `e2e/razem.spec.ts`, `src/graj/audio/engine.ts` (`EngineOptions`), `src/graj/music/sequencer.ts` (`seek`)
- **Detail**: `git diff origin/main...HEAD` is 74 files; about 25 belong to the `razem-w-jednym-pokoju` change, which reached this branch through the earlier base-branch merge (`1bb1797`, base `e76972b` includes PR #33). `origin/main` (`3878eac`) does not contain them yet. They are not this increment's work and are unchanged by the review. Whoever merges must expect GitHub to show them in this PR until the Together PR is merged first, or accept them arriving together.
- **Fix**: none in code; merge the Together PR before this one if its diff should stay minimal.
- **Decision**: ACCEPT — branch ancestry, not a scope drift of this increment.

### F3 — E2E could not run in this sandbox
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: `e2e/graj.spec.ts`, plan criterion 4.3
- **Detail**: The Playwright browser build the repo expects (1248) is not installed here; all launches fail before any assertion. Merged e2e specs (snapshot, hints, answer game, offline) were read in the merge diff and look consistent with the screens, but are not executed.
- **Fix**: none; CI or the preview check runs them.
- **Decision**: ACCEPT — environment limit, `e2e-skipped` guard raised.

## Round 1
Review of merge `f460618` only; the increment's own code was approved in the earlier reports (`impl-review-inc-1.md`, round 2).
