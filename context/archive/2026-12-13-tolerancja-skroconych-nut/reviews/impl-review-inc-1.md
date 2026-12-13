<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Tolerancja skróconych nut

**Plan**: context/changes/tolerancja-skroconych-nut/plan.md   **Scope**: increment 1 (phases 1-3)   **Date**: 2026-12-13
**Round**: 1   **Verdict**: APPROVED   **Findings**: 3

Base for the diff: `origin/main` (local `main` is stale at 3b2dc06; `git diff origin/main...HEAD`). Code diff: 14 files under `src/`, 357 insertions, 18 deletions; reviewed inline (no evidence subagents: the changes are tightly coupled and the diff is small).

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS (no `context/architecture/` model, gate not applicable) |
| Pattern Consistency | PASS |
| Success Criteria | PASS (e2e 3.4 SKIPPED, environment) |

## Success criteria run locally
- `pnpm typecheck` (tsc -b): PASS
- `pnpm lint` (eslint .): PASS
- `pnpm build`: PASS (PWA bundle generated)
- `pnpm test` full: PASS, 117 files, 1246 tests (includes the new compare, quantize, results, staffModel, Staff and legend tests)
- `pnpm test:e2e e2e/spike-nuty-narrow.spec.ts e2e/melodia.spec.ts`: SKIPPED. Retried once with the repo's own command; both specs fail at browser launch (`Executable doesn't exist ... chrome-headless-shell`, Playwright chromium not installed). Environment, not the change. `e2e-skipped` soft guard.
- Manual 3.5, 3.6: pending (greyscale / colour-blind viewing at 390 px; design standard check).

## Plan adherence
- `quantize.ts:5-10,25`: optional `exactEighths`, always set by `quantize`; `durationEighths` unchanged (MATCH).
- `compare.ts:12-14,25,114-129`: `shortenedMinRatio` 0.75, epsilon, `durationTolerated` on each reference entry, existing ±1 rule kept as the OR branch; wrong pitch, missing and extra paths untouched (MATCH).
- `staffModel.ts:238-249`: tolerated note drawn at reference value, capped by reference end, next played onset and bar end; `StaffSlot.grade` added; yellow #ca8a04 -> #a16207; `GRADE_MARKS` exported (MATCH).
- `Staff.tsx:30-49,129-140`: glyph per played-row slot with `data-grade`, bold sans-serif 13 px, status colour, reference row none; `SYSTEM_HEIGHT` 230 -> 250 to make room (MATCH).
- Legends in `SpikeScreen.tsx` and `MelodyCheckScreen.tsx` show glyph next to the dot, dot `aria-hidden`; README gained the two lines (MATCH). Legend text unchanged.
- Telemetry, `functions/`, onset rules, 50%-quarter grading untouched. No out-of-plan files.

## Findings
### F1 — Glyph and layout fit unverified in a browser
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: `src/spike-nuty/Staff.tsx:23,29-31,129-140`
- **Detail**: Glyph placement (28 px below the stave, 22 px below a low note, floor at system bottom - 4) and the taller system were only asserted in jsdom; the narrow-screen e2e could not run. Collision with the next system or the row label is covered by the pending Manual 3.5.
- **Fix**: None in code; check manually on the preview at 390 px.
- **Decision**: ACCEPT — covered by Manual 3.5 and the QA brief; `e2e-skipped` guard raised.

### F2 — A late note with a tolerated shortening is drawn at the reference length while orange
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: `src/spike-nuty/logic/compare.ts:119-125`, `src/spike-nuty/staffModel.ts:241-247`
- **Detail**: `durationTolerated` depends on pitch and length only, so a late (orange) note that is also slightly short is drawn at the reference value (clipped to the next onset). This matches the plan contract ("pitch matched, shorter, ratio >= 0.75"), and bars stay full (tested: "clips a late tolerated note").
- **Fix**: None.
- **Decision**: ACCEPT — matches the plan's Contract; onset rules unchanged.

### F3 — A missed note spanning several rest pieces would show one glyph per piece
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: `src/spike-nuty/staffModel.ts:119-141,278-279`
- **Detail**: `rests()` stamps `grade: 'red'` on every piece. Reference durations are single VexFlow values, so a fully missed note is one rest; a partly covered one (sustained neighbour) can split into two and show two ✗. Cosmetic.
- **Fix**: Optionally mark only the first piece of a red rest run.
- **Decision**: ACCEPT — cosmetic, rare, not in the plan's criteria.

## Round 1
First review; no prior round.
