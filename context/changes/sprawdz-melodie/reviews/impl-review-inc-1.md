<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Sprawdź melodię (S-09)

**Plan**: context/changes/sprawdz-melodie/plan.md   **Scope**: increment 1 (phases 1-2, full plan)   **Date**: 2026-12-08
**Round**: 1   **Verdict**: APPROVED   **Findings**: 8

Base: `feat/graj-z-podkladem/1` (stacked on S-01); diff `git diff feat/graj-z-podkladem/1...HEAD`, 14 code files, about 1040 changed lines of code, so two read-only evidence subagents (sonnet) gathered plan-drift and safety evidence; every finding below was checked against the code by the reviewer.

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS |
| Pattern Consistency | PASS |
| Success Criteria | PASS |

## File classification
- **In plan and diff (14):** `src/melodia/{melodyCheck.ts,melodyCheck.test.ts,copy.ts,MelodyCheckScreen.tsx,MelodyCheckScreen.test.tsx,lazy.ts}`, `src/start/{route.ts,route.test.ts,StartShell.tsx,StartShell.test.tsx}`, `src/graj/{GrajScreen.tsx,GrajScreen.test.tsx,copy.ts}`, `e2e/melodia.spec.ts`.
- **In diff, not in plan:** none (only the change's own `context/` artifacts).
- **In plan, not in diff:** none.
- Nothing under `src/spike-nuty/`, `functions/` or `src/played-minutes/` changed.

## Plan adherence (summary)
All Phase 1 and Phase 2 contracts match: `CHECK_MELODIES` (`melodyCheck.ts:10-17`), `transpositionFor` (`:20-22`), `checkInstruments` without Perkusja (`:25-27`), `RECOGNITION_MIN = 0.7` with null and no-events as not recognized (`:30,49-51`), `describeCheck` shape (`:48-69`); copy without "Wynik" or "%", Polish plurals and the legend in words (`copy.ts`); iOS gesture with `createAudioContext`/`resume()` and `openMic` inside the tap (`MelodyCheckScreen.tsx:186-192`); fixed grading (60 BPM, 5 s prep, audible metronome, `autoLatency`, `ignoreOctave`, `soundingToWritten`, half-eighth cutoff and 80 ms click windows, `:27-28,124-125,159-173,208`); teardown on Stop, auto-stop, Back and unmount, including a mic granted after Stop or unmount (`:146-158,202-206,231-242`); `useUnsavedWork(busy)` (`:105-107`); staff on a white card (`:304`); route `melodia`, `Suspense` render with `onBack` → `graj`, optional `onCheckMelody` button on the picker only (`GrajScreen.tsx:43,166-170`). The permission `catch` is guarded by `sessionRef.current === session` (`:195-199`), an improvement over the spike.

## Success criteria
| # | Command | Result |
|---|---|---|
| 1.1 / 2.1 | `pnpm vitest run --reporter=json` (full suite) | PASS: 792/792 tests, 248 suites, 0 failed |
| 1.2 | `grep -rEn "telemetry/(queue\|api\|settings)\|device-id\|fetch\(" src/melodia` | PASS: no match (exit 1) |
| 1.3 | `git diff --quiet feat/graj-z-podkladem/1 -- src/spike-nuty functions` | PASS: exit 0 |
| 1.4 / 2.5 | `pnpm lint && pnpm typecheck` | PASS: exit 0 |
| 2.2 / 2.3 | `playwright test e2e/melodia.spec.ts e2e/graj.spec.ts e2e/spike-nuty-narrow.spec.ts` (temporary uncommitted config on port 4183, `vite preview --port 4183 --strictPort`, removed afterwards) | PASS: 4 passed (10.1 s); the melody spec asserts zero `/api/` requests |
| 2.4 | `pnpm build`; entry `./assets/index-KfFPEzkS.js` from `dist/index.html` grepped for `VexFlow` and `pitchy` | PASS: build exit 0, 0 matches; VexFlow sits in the lazy `record-*.js` chunk |
| 1.5 | Manual: real instrument on a phone | pending (`manual-pending`) |
| 2.6 | Manual: start screen unchanged, button reachable at 360 px | pending; partial evidence: the e2e spec runs at 360 px and checks three entries, the log link and the button |

Architecture boundary gate: not run, `context/architecture/model.c4` does not exist. Bug-mode gate: not applicable (no `**Mode**: bug`).

## Findings

### F1 — The audio context is suspended, never closed, when the screen goes away
- **Severity**: OBSERVATION
- **Impact**: MEDIUM
- **Dimension**: Safety & Quality
- **Location**: src/melodia/MelodyCheckScreen.tsx:146-158, 231-237
- **Detail**: `teardown` calls `ctx.suspend()`; the unmount effect never calls `close()`. Each visit to `#melodia` that reaches Start creates one context and leaves it suspended. Repeated Graj ↔ melody-check navigation accumulates suspended contexts, which older iOS Safari versions cap.
- **Fix**: close `ctxRef.current` in the unmount effect; better as one follow-up across Graj (`src/graj/session.ts:96`), played-minutes and the spike, which share the pattern.
- **Decision**: ACCEPT — the plan's teardown contract says "suspend the context … on unmount" (Critical Implementation Details) and every other audio screen in the codebase does the same; a fix here alone would not remove the pattern.

### F2 — Stop during the permission prompt or the prep countdown shows "could not recognize"
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/melodia/MelodyCheckScreen.tsx:159-176, 186-199
- **Detail**: a Stop before the downbeat yields zero graded frames, so the player sees the not-recognized message and its "play closer" tip after cancelling. Also `resumed` (`ctx.resume()`) is awaited only after `openMic`; if both reject, the `resume()` rejection is unhandled (rare).
- **Fix**: return to the melody choice when nothing was captured after a manual Stop; attach a no-op `catch` to `resumed`.
- **Decision**: ACCEPT — same behaviour as the spike the plan reuses (`SpikeScreen.tsx:257-276`); the plan's flow ends every Stop in the result view; no data or resource is lost.

### F3 — The e2e spec only reaches the not-recognized branch
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: e2e/melodia.spec.ts:41-50
- **Detail**: Stop is pressed 1.5 s after Start, inside the 5 s prep, so the `summary` side of `summary.or(notRecognized)` cannot occur. `page.on('request')` also does not see requests a service worker makes on its own (the app's generated worker only serves the precache).
- **Fix**: assert the not-recognized message explicitly, or listen on the browser context.
- **Decision**: ACCEPT — plan criterion 2.2 asks for "either the summary or the could-not-recognize message"; the checked path is covered by unit tests (`MelodyCheckScreen.test.tsx:113,133`).

### F4 — Copy imports mic messages through the played-minutes barrel
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: src/melodia/copy.ts:2
- **Detail**: the plan's import list for the option does not name `src/played-minutes/`; `MIC_MESSAGES` comes from its barrel, which also re-exports the play-session store and listener.
- **Fix**: none needed now; import from `played-minutes/copy.ts` if the barrel ever gains side effects.
- **Decision**: ACCEPT — constants only, no telemetry, network or storage call, the module is in the main chunk already, and criterion 1.2 passes.

### F5 — Small copy hygiene items
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Pattern Consistency
- **Location**: src/melodia/MelodyCheckScreen.tsx:342; src/melodia/copy.ts:7
- **Detail**: "Nuta {nr}, {name}: {what}" is written in JSX instead of the copy module; `INSTRUMENT_NOTE` is exported but unused; `nr` is the row number of `noteRows` (extra notes count as rows), so after an extra note the number is not the melody note's position.
- **Fix**: move the line into `copy.ts`, drop the unused constant.
- **Decision**: ACCEPT — no player-visible defect; the numbering matches the spike's note list the plan reuses.

### F6 — The countdown cue is a polite live region updated on every beat
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/melodia/MelodyCheckScreen.tsx:77
- **Detail**: a screen reader would announce every prep second and beat while the player is playing.
- **Fix**: announce only phase changes.
- **Decision**: ACCEPT — the cue is the plan's visual count-in; no accessibility requirement in the plan or PRD covers screen-reader pacing.

### F7 — change.md still says `implementing`
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: context/changes/sprawdz-melodie/change.md:4
- **Detail**: every `#### Automated` row is `[x]`, but the implementer's progress commit (1ae377c) did not flip the status to `implemented`, so this review cannot set `impl_reviewed` (rs-impl_review Outputs).
- **Fix**: none in code; rs-archive records the non-final status.
- **Decision**: ACCEPT — process state only; carried as an `archive-warning` guard.

### F8 — "Brawo!" when every note matches
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Scope Discipline
- **Location**: src/melodia/copy.ts:19
- **Detail**: a short praise line on an all-matching result.
- **Fix**: none.
- **Decision**: DISMISS — not a badge, reward, ranking or percent (ADR 0002); PRD v2 forbids grading improvisation, and this is a check against notes, which the slice asks for.
