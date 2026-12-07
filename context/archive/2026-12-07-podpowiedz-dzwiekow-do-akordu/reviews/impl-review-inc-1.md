<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Podpowiedź dźwięków do akordu

**Plan**: context/changes/podpowiedz-dzwiekow-do-akordu/plan.md   **Scope**: increment 1 (phases 1-3)   **Date**: 2026-12-07
**Round**: 1   **Verdict**: APPROVED   **Findings**: 1

Base branch: `feat/graj-z-podkladem/1` (stacked). Reviewed by reading every changed code file directly (pure logic, session, screen, tests, e2e); no evidence subagents (the logic is a few small files and fully covered by table-driven tests).

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS (no `context/architecture/model.c4`; gate not applicable) |
| Pattern Consistency | PASS |
| Success Criteria | PASS |

## Success criteria run locally
| Check | Result |
|---|---|
| `pnpm lint` | PASS (exit 0) |
| `pnpm typecheck` (`tsc -b`) | PASS (exit 0) |
| `pnpm test` (vitest, whole repo) | PASS: 78 files, 851 tests, 0 failed |
| `pnpm build` | PASS (exit 0; existing chunk-size warning for the spike chunk, unrelated) |
| `pnpm test:e2e` | PASS: 22/22, including the new `note hints ... follow the key` test, the other Graj specs, practice-log specs and the `?spike=nuty` spec |

Manual rows 1.4, 2.3, 3.4 stay pending (teacher check of written notes; 360 px layout on a real phone; three instruments on a phone). They go to the QA brief and the `manual-pending` guard. Diff evidence exists for each (panel markup with large chips, `min-w-12`, `flex-wrap`; table entries for the three instrument kinds).

## Plan adherence notes
- Three phases as planned; files match the plan (`hints/{transpositions,scales,spelling,index}.ts`, `ChordInfo.key`, `GrajState.hint`, `HintPanel`, copy, e2e, README). No out-of-plan files.
- Transposition values checked by hand: trumpet/clarinet/soprano/tenor sax +2, alto sax +9, horn +7 (written = sounding + shift); tenor sax octave drop is irrelevant to note names. Spelling verified for sharp and flat keys (letters once each, Polish `H`/`B`/`Es`/`As`).
- Hint is computed in the existing `onChord` handler with the session's instrument; key changes re-fire it because the chord name changes at the same bar line (proved by the e2e step).
- Panel renders only in the playing view; absent before the first chord and after Stop; wording never judges a note (test asserts it); no change to audio, end path, store, profile, spike.

## Findings
### F1 — Key line wording differs from the plan's example
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: `src/graj/copy.ts` (`hintKeyLine`)
- **Detail**: The plan's example was "Zapis na trąbkę (strój B): D-dur"; the code renders "Zapis dla instrumentu Trąbka (strój B): D-dur". It avoids Polish case declension of free-form instrument names, which is a sound reason; the meaning is the same and the plan gave the line as an example, not a contract.
- **Fix**: none needed.
- **Decision**: ACCEPT — deliberate simplification (names come from the profile, so inflecting them is not possible in general).

## Guards
- `manual-pending`: 1.4, 2.3, 3.4.
