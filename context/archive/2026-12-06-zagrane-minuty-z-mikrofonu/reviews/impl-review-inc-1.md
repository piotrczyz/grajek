<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Played minutes counted from the microphone

**Plan**: context/changes/zagrane-minuty-z-mikrofonu/plan.md   **Scope**: increment 1 (phases 1-4)   **Date**: 2026-12-06
**Round**: 1   **Verdict**: APPROVED   **Findings**: 3

Base: `origin/main` (5d95106); diff `5d95106...HEAD` = 21 files, 5 production files plus 7 test files in `src/played-minutes`, the migration, `App.tsx`, `App.test.tsx`, `db.test.ts`, one e2e spec, and the change folder. The review read the changed production files directly (about 1100 lines, one new module); no evidence subagents were launched.

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS |
| Pattern Consistency | PASS |
| Success Criteria | PASS |

## Success criteria (run locally in the worktree)
| Check | Result |
|---|---|
| `pnpm vitest run` (full suite, json reporter): 682 tests, 0 failed (includes heard/counter/store/migration/listener/card/App tests, spike suites unchanged) | PASS |
| `pnpm lint` | PASS (exit 0) |
| `pnpm typecheck` (`tsc -b`) | PASS (exit 0) |
| `pnpm build` | PASS (exit 0; the >500 kB warning is the lazy `SpikeScreen` chunk, unchanged) |
| `pnpm test:e2e` (19 specs incl. `played-minutes.spec.ts` and `spike-nuty-narrow.spec.ts`) | PASS |
| 3.4 (Manual) real iPhone and Android, playing near the phone | pending, human |

Architecture gate: `context/architecture/model.c4` does not exist, so the audit is not applicable.

## Findings
### F1 — Detection thresholds are untuned guesses
- **Severity**: OBSERVATION
- **Impact**: MEDIUM
- **Dimension**: Safety & Quality
- **Location**: `src/played-minutes/heard.ts:38-58`
- **Detail**: The level margin, clarity 0.5, steady-level test and 2 s bridge are guesses until T1/T2 recordings exist. The gate also takes the first frame as the room level (`heard.ts:83`), so a player already sounding on the very first frame is only heard after the level dips. Both are recorded in the plan (Implementation Approach, "What we're NOT doing") and the constants sit in one file with tests that pin them.
- **Fix**: none now; retune from T1/T2 data and the manual phone check (3.4).
- **Decision**: ACCEPT — deliberate trade-off recorded in the brief's Key decisions (Heard gate, Consult).

### F2 — Production module imports microphone code from the spike
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Pattern Consistency
- **Location**: `src/played-minutes/listener.ts:10`, `src/played-minutes/copy.ts:2`
- **Detail**: `openMic`, `createAudioContext`, `MicError` come from `src/spike-nuty/audio/mic.ts`, and `pitchy` now lands in the main bundle (`index` chunk 304 kB) instead of only the lazy spike chunk. The plan chose this on purpose to leave the spike untouched (brief, "Mic code reuse"); the spike itself has no diff.
- **Fix**: when the spike is retired, move `mic.ts` next to the listener.
- **Decision**: ACCEPT — brief Key decision "Mic code reuse".

### F3 — Manual check on real phones still open
- **Severity**: OBSERVATION
- **Impact**: MEDIUM
- **Dimension**: Success Criteria
- **Location**: plan.md Progress 3.4
- **Detail**: Real instrument versus speech and silence on iPhone and Android, with the installed web app, cannot be verified from the diff or from Chromium's fake microphone. The e2e uses a synthetic 440 Hz tone. Lifecycle (hidden page finalizes once, wake lock best effort) is covered by fake-driven unit tests only.
- **Fix**: human check on the preview / real devices; record results as starting data for T1/T2.
- **Decision**: ACCEPT — `manual-pending` guard.

## Checks that found nothing
- Plan adherence: every planned file exists with the planned contracts (`createHeardGate`, `createPlayedCounter`, `PlaySessionStore`, `startListening`, card props); migration v6 is appended and existing migrations are untouched (`migrations.ts:50-58`); `db.test.ts` covers fresh v6 and a v5 upgrade keeping data.
- Scope: no files outside the plan; practice log, weekly goal, badges and `?spike=nuty` untouched (no diff under `src/spike-nuty`, `src/practice`, `src/main.tsx`).
- Safety: no network or telemetry; no frame buffer (memory constant); audio context, mic and wake lock released on one finalize path (Stop, hidden, pagehide, unmount); empty sessions are not saved and `save` rejects `playedMs <= 0` or `> totalMs`; save failure keeps the record and offers a retry.
- Local-time week boundaries use `weekDays`/`dayKey`; DST-safe previous-week construction (`playSessionStore.ts:82`).
- ADR 0002 respected: no goals, streaks, rankings or grading on the card.
