<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Razem w jednym pokoju (Together in one room)

**Plan**: context/changes/razem-w-jednym-pokoju/plan.md   **Scope**: increment 1 (phases 1-4)   **Date**: 2026-12-07
**Round**: 2   **Verdict**: APPROVED   **Findings**: 5
**Base**: feat/graj-z-podkladem/1 (stacked)

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | WARNING |
| Architecture | PASS |
| Pattern Consistency | PASS |
| Success Criteria | PASS |

## Findings
### F1 - A malformed percent-escape in the room hash crashes the whole app
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/together/roomCode.ts:93 (called during render at src/start/StartShell.tsx:51)
- **Detail**: `parseRoomHash` calls `decodeURIComponent` unguarded. A hash such as `#razem/%` or `#razem/%E0%A4%A` throws `URIError` (verified: `decodeURIComponent('%')` throws). `StartShell` calls it during render and the app has no error boundary, so a bad or hand-edited link blanks the app, and a reload keeps doing it while the hash stays. No test covers it.
- **Fix**: Wrap the decode in try/catch and return `null` (or the raw slice) on failure; add a `roomCode.test.ts` case for `#razem/%zz` and a `StartShell.test.tsx` case that the shell still renders Together with an empty code.
- **Decision**: FIXED (9282649) - verified r2

### F2 - E2E waiting-view assertion can miss the short waiting window
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: e2e/razem.spec.ts:79
- **Detail**: After both clicks, `first.getByTestId('waiting')` must contain "Wchodzimy za". The waiting phase lasts from the tap to the first sounding note: at least 0.3 s, at most one bar (about 2.3 s at 105 BPM). Playwright's poll interval plus click round-trips make a miss possible when the next bar line is close, so the spec can flake in CI. It passed here (25/25).
- **Fix**: Do not depend on catching the waiting view after the click: assert it with a locator promise started before the click (`const waiting = expect(...).toContainText(...)` awaited with the playing check), or assert the countdown only on a unit level (already covered in `TogetherScreen.test.tsx`).
- **Decision**: FIXED (9282649) - verified r2

### F3 - Late context start puts a phone permanently off the grid
- **Severity**: WARNING
- **Impact**: MEDIUM
- **Dimension**: Safety & Quality
- **Location**: src/together/session.ts:119, 204
- **Detail**: `begin()` maps a bar line to audio time with `ctx.currentTime`. If `resume()` has not settled within the 2 s fallback (or a context is suspended and resumed later without the page hiding), `currentTime` is still frozen, the mapping is wrong once the clock starts, and the engine's lag check (`nextTime` behind `now`) never fires, so the phone stays off the grid. The plan names this exact order as "unverified on iOS" and keeps the 2 s fallback deliberately (plan, "Order inside the tap"; Key decisions row "Shared start"; Manual 4.6). Normal path (`resume()` resolved) is correct.
- **Fix**: Optional later: in the fallback, start only when `ctx.state === 'running'`, or let the engine call `resync` when the wall-clock offset exceeds a threshold. Decide after F4 / criterion 4.6 on real iOS.
- **Decision**: ACCEPT - deliberate recorded trade-off (plan 2 s fallback, brief Key decisions "Shared start"/"Clock"); carry to the F4 write-up.

### F4 - Minor robustness and plan-faithfulness points in the screen
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: src/together/TogetherScreen.tsx:196, :50, :159-166, :335-343
- **Detail**: (a) the bar total uses `DEFAULT_PIECE` not the room's piece (one piece today, so no visible bug); (b) `navigator.clipboard` undefined (non-secure context) throws synchronously in the share fallback, so no "failed" note; (c) `start()` throwing (no `AudioContext`) shows no message, same as Graj; (d) the join field has `maxLength={12}`, so a pasted full link is rejected (typed code and opened link work). Also session `begin()` does not check `ctx.state === 'running'` after `resume()` resolves (a resolved `resume()` means running).
- **Fix**: Use the room's piece for the total; guard the clipboard call; optionally accept a pasted link.
- **Decision**: ACCEPT - none changes the delivered behaviour today; (c) matches Graj.

### F5 - Steady audio-clock drift is never corrected
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/graj/audio/engine.ts (resync), src/together/session.ts
- **Detail**: `resync` fires only on a scheduler stall of more than 0.5 s. Slow drift of tens of ppm could add up to about 100 ms over a long lesson.
- **Fix**: None now.
- **Decision**: ACCEPT - plan "What we're NOT doing" and Performance Notes; Manual 4.5 and test F4 measure it.

## Checks run (round 1)
- `pnpm lint` PASS; `pnpm typecheck` PASS; `pnpm build` PASS (PWA generated, 15 precache entries).
- `pnpm exec vitest run --reporter=json`: 829 tests, 829 passed, 0 failed.
- `pnpm test:e2e`: 25 passed (razem x4, graj, played-minutes, practice log, spike).
- Architecture gate: `context/architecture/model.c4` not present; SKIPPED (nothing to audit).
- No change under `functions/`, `firestore.rules`, `firebase.json`, `package.json`, `pnpm-lock.yaml` (verified from the diff stat).
- Not bug mode. Cross-package imports: none (single package).

## Plan adherence notes
All planned files are present and match the contract (grid, roomCode, sequencer start/seek, engine options, session, screen, route, entry, e2e, README). One resolve-in-order detail: the session resumes the one context synchronously in the tap and reads the clock only after `resume()` settles or the 2 s fallback (`session.ts:118-122, 204`). Together imports nothing from `src/played-minutes/` and no `fetch`/`getUserMedia`/storage call exists in non-test code. The engine with no options is identical to the base behaviour. Extra files outside the plan list: the three change files under `context/`, and test-file edits for `engine.test.ts`, `sequencer.test.ts`, `StartShell.test.tsx` (planned in substance); `StartShell` now keeps the hash as state with `key={hash}` (needed for a link opened while Together is on screen; no behaviour regression).

## Manual criteria (pending, for the human)
- 4.4 Two or three real phones, same code, same beat and chord.
- 4.5 No audible drift over a few minutes; note offsets for F4.
- 4.6 iOS Safari: sound after the tap, countdown ends on the bar line (relates to F3).

## Round 2
Re-review of fix commit 9282649 (read `reviews/fix-r1.md` and the commit diff). F1: `parseRoomHash` now returns `null` on a malformed escape; `roomCode.test.ts` asserts `#razem/%`, `#razem/%zz`, `#razem/%E0%A4%A` give `null` (throw-asserting, red before per fix-r1) and `StartShell.test.tsx` asserts Together still renders with no code for `#razem/%zz`. F2: the `waiting` assertion is started before the clicks and awaited with both playing checks. F3-F5 untouched (ACCEPT); the fix stayed inside the files of the findings.
Re-run: `vitest run src/together src/start` 67/67 passed; `pnpm lint` and `pnpm typecheck` clean; e2e (razem and graj specs plus the rest of the suite) 25/25 passed through a temporary Playwright config outside the repo on port 4311 (deleted afterwards, not committed). Full unit suite not re-run: `fix-r1.md` records 831/831 against the round-1 baseline of 829. Red-first proof not repeated (recorded by the implementer).
