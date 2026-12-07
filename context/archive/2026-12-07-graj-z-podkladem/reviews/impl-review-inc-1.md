<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Graj z podkladem

**Plan**: context/changes/graj-z-podkladem/plan.md   **Scope**: increment 1 (phases 1-4, full plan)   **Date**: 2026-12-07
**Round**: 1   **Verdict**: APPROVED   **Findings**: 10 (0 critical, 0 warning, 10 observation)
**Base**: origin/feat/zagrane-minuty-z-mikrofonu/1 (stacked; `git diff <base>...HEAD`, 55 files, +3297/-22)

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS (observations only) |
| Architecture | PASS (no `context/architecture/model.c4`; gate not applicable) |
| Pattern Consistency | PASS |
| Success Criteria | PASS |

## Success criteria run locally (worktree, node_modules present)
| Check | Result |
|---|---|
| `pnpm lint` | PASS (no output after `eslint .`) |
| `pnpm typecheck` (`tsc -b`) | PASS |
| `pnpm test` | PASS: 77 files, 769 tests |
| `pnpm build` | PASS: PWA generateSW, 15 precache entries (1093.62 KiB) |
| `pnpm test:e2e` | PASS: 21 passed (31.6 s), including `graj.spec.ts` (first sound within 12 s under 4x CPU throttle, saved session, offline reload), `played-minutes`, `spike-nuty-narrow` and the 13 practice-log specs on `./#dziennik` |

Manual rows 2.5, 3.5, 4.7, 4.8 are `[ ]` (real phone needed) and stay pending (`manual-pending` guard). Diff evidence exists for 4.8 (manifest `start_url` untouched, start screen is the `./` view, log link on `StartScreen`) and 4.7 (no-network first sound path; e2e bar proves 12 s on Chromium under throttle only).

## Plan adherence (evidence)
- Engine: `start()` synchronous, schedules at `currentTime + 0.05`, never awaits `resume()` (`src/graj/audio/engine.ts:97-105`); master gain set once (`voices.ts:39`), only the stop ramp touches it; style/key adopted on bar line only (`sequencer.ts:195-199`), tempo next step; `stop()` idempotent.
- Session: both contexts created and resumed before any await (`src/graj/session.ts:119-124`); listener starts on first backing sound or a 1.5 s fallback with the pre-made context (`:205, :223-224`); mic refusal sets status and never touches the engine (`:215-219`); one `end()` guarded by `ended` serves stop, listener `finished`, page hidden and unmount (`:163-187`, `GrajScreen.tsx:119-123`); saves once only when `playedMs > 0` with `withBacking: true` and instrument (`:175-186`).
- `src/played-minutes`: only optional `withBacking?`/`instrument?` fields and index exports added (+36/-0); `listener.ts`, `heard.ts`, `validate`, `weekTotals` and the card untouched.
- Existing e2e specs: 15 `goto('./')` lines swapped to `./#dziennik`, one-for-one, no assertion changed; `spike-nuty-narrow.spec.ts` untouched.
- Files in diff not named in the plan: `src/graj/audio/fakeContext.ts` (test helper), `src/start/entries.ts` (the "entries are data-driven" contract), test files. No stray product files.

## Findings
### F1 — Plan's counts of e2e specs differ from the code
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: plan.md Current State (18 `goto('./')` in 15 specs; "14 specs")
- **Detail**: Actual: 15 calls in 13 specs, all moved. Nothing is missing; `e2e/installability.spec.ts` (`:31`, `:67`) still opens `./`, which is right because it checks manifest and meta tags, not a view.
- **Fix**: none
- **Decision**: ACCEPT — counting slip in the plan, behaviour as intended.

### F2 — Start-up failure is not handled (no `AudioContext`, constructor throws)
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: `src/graj/session.ts:119-124`, `src/graj/GrajScreen.tsx:126-132`
- **Detail**: `createContext`, `createEngine` and `engine.start()` are not in a try/catch. On a browser with no Web Audio the tap does nothing visible, and if the second context or the engine throws the first context is not closed. Target browsers (Android Chrome, iOS Safari 14.5+) all have it, so this is an edge.
- **Fix**: wrap start-up, close what was created, show "this browser can't play sound" copy (follow-up).
- **Decision**: ACCEPT — unreachable on the supported phones; record for a later hardening pass.

### F3 — `persist` setup can throw and leave the result on "saving"
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: `src/graj/session.ts:154-160, 186`
- **Detail**: `d.newId()` (`crypto.randomUUID`, secure origins only) or `createIndexedDbPlaySessionStore()` throwing after `ended = true` propagates out of `stop()` and the screen stays on "Zapisuję…". The app is served over HTTPS/localhost (secure), so `randomUUID` exists.
- **Fix**: try/catch around record and store creation, set `save-failed` with the record.
- **Decision**: ACCEPT — not reachable on a secure origin; `PlayedMinutesCard` has the same shape.

### F4 — No wake lock while the microphone is denied, unavailable or pending
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: `src/graj/session.ts:119-225`, `src/played-minutes/listener.ts:171`
- **Detail**: The only wake lock is requested by the F-01 listener after the mic is granted. With the mic denied the screen can auto-lock, which fires the page-hidden path and ends the session (plan "Session end is one path": hiding the page stops the backing, by design). The default path (mic granted) is covered.
- **Fix**: request a screen wake lock in `startGraj` itself, or document the limit.
- **Decision**: ACCEPT — consistent with the plan's page-hidden rule; add to the real-phone check (3.5 / 4.7).

### F5 — Speaker backing may be counted as playing (known risk)
- **Severity**: OBSERVATION
- **Impact**: MEDIUM
- **Dimension**: Safety & Quality
- **Location**: `src/graj/session.ts:6-14`; `src/played-minutes/heard.ts:69-75, 93-94`
- **Detail**: By design the F-01 gate is unchanged; the backing is soft, continuous and constant-gain so it is absorbed into the floor, and sessions carry `withBacking: true` so T1/F1 can separate them. No automated test can prove silence-with-backing counts zero; it is Manual 3.5 and handed to T1. Brief row 3 and "Open risks" record this as a decision-to-verify.
- **Fix**: none in this increment; if T1 shows false detection, feed the gate the app's own output level or ask for wired headphones.
- **Decision**: ACCEPT — brief Key decisions row "Counting minutes in Graj"; `decision-to-verify` guard carried.

### F6 — Level test proxy ignores per-voice gain
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: `src/graj/music/sequencer.ts` (`loudnessProxy`), `src/graj/audio/voices.ts:32` (`VOICE_GAIN`), `src/graj/music/level.test.ts`
- **Detail**: The 2x loudest/quietest guarantee is on summed velocities; kick/hat/bass get extra gain in `voices.ts`, so the real ratio is not exactly what the test states. Estimated worst-case sum stays near 1.1 before a 0.7 master gain and a compressor, so clipping is unlikely; real loudness is Manual 2.5.
- **Fix**: apply `VOICE_GAIN` in the proxy or state the limit in the test.
- **Decision**: ACCEPT — judged on the phone in 2.5.

### F7 — Velocity 0 in the style data would throw in the scheduler
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: `src/graj/audio/voices.ts:105, 123, 156`
- **Detail**: `exponentialRampToValueAtTime(0, …)` throws a `RangeError`; `styles.ts` invites owner edits of velocities. A zero velocity would throw every 25 ms tick.
- **Fix**: skip events with `velocity <= 0` in `playEvent`.
- **Decision**: ACCEPT — shipped data has no zero; worth hardening when the owner swaps the repertoire.

### F8 — IndexedDB store opened once per session; app update hold ends before save settles
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Pattern Consistency
- **Location**: `src/graj/session.ts:155`; `src/graj/GrajScreen.tsx:98`
- **Detail**: Each `startGraj` without an injected store opens its own connection (the card does one per mount); `useUnsavedWork` is true only while playing, not while a save is in flight or failed. Same behaviour as `PlayedMinutesCard`.
- **Fix**: create the store once in the screen and pass it in; hold updates while `saving` / `save-failed`.
- **Decision**: ACCEPT — matches the neighbour pattern; small gap.

### F9 — Accessibility details
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Pattern Consistency
- **Location**: `src/graj/GrajScreen.tsx:190-208, 231-240`
- **Detail**: Style choice uses `role="radio"` buttons without arrow-key handling (the same pattern as `WeeklyGoalCard.tsx:245` and `LogPractice.tsx:120`); the `role="status"` region updates every second (as in other cards). Stepper values are not announced; focus falls to `body` when the screen changes.
- **Fix**: later a11y pass: real radios, move per-second time out of the live region, focus the heading on phase change.
- **Decision**: ACCEPT — consistent with repo patterns.

### F10 — Graj ships in the main chunk; suspended context stalls silently
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: `src/start/StartShell.tsx:2`; `src/graj/audio/engine.ts:97-119`
- **Detail**: Eager bundle is the plan's decision (no fetch on the critical path). If iOS suspends the context mid-session (a call), `currentTime` freezes and the scheduler waits; minutes would run against silence. Acceptable for v1; for the real-phone check.
- **Fix**: none now.
- **Decision**: ACCEPT — plan Performance Notes; edge for the manual check.

## Guards
- `manual-pending`: 2.5, 3.5, 4.7, 4.8 (real phone).
- `decision-to-verify`: speaker backing may be counted as playing; quiet playing within about 12 dB of the speaker bleed goes uncounted (F5).
