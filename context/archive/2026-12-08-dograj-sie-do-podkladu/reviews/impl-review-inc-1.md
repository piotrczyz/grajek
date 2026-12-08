<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Dograj się do podkładu

**Plan**: context/changes/dograj-sie-do-podkladu/plan.md   **Scope**: increment 1 (phases 1-4, full plan)   **Date**: 2026-12-08
**Round**: 2   **Verdict**: APPROVED   **Findings**: 7

Diff: `git diff feat/graj-z-podkladem/1...HEAD` (stacked on S-01; base = `feat/graj-z-podkladem/1`). 30 code files, about 3,000 lines. Evidence was gathered by two read-only subagents (plan drift; safety and patterns). The reviewer re-read the session controller, the render loop and the screen's end states directly.

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS |
| Pattern Consistency | PASS |
| Success Criteria | PASS |

## Success criteria run
| Criterion | Command | Result |
|---|---|---|
| 1.4 / 2.4 / 3.4 / 4.3 typecheck | `pnpm typecheck` | PASS (exit 0) |
| 1.4 / 2.4 / 3.4 / 4.3 lint | `pnpm lint` | PASS (exit 0) |
| 1.1-1.3, 2.1-2.2, 3.1-3.3, 4.1-4.2 unit suite | `vitest run --reporter=json` (one full run) | PASS for the diff: 838/839. The only failure is `src/practice-time/PracticeTimeCard.test.tsx:73` (`hasUnsavedWork()` still true right after the save). The file is not touched by the diff and passes 9/9 when run alone, 3 runs out of 3, so it is a load-timing flake (F7). |
| 2.3 / 4.3 build + worklet precache | `pnpm build && grep -q recorder-worklet dist/sw.js` | PASS; `dist/recorder-worklet.js` emitted, precache 16 entries |
| 4.4 Playwright | full suite on port 4182, temporary config with `pnpm build && pnpm preview --port 4182 --strictPort` (deleted after) | PASS, 22/22, including `e2e/dograj.spec.ts`. A first attempt that served a pre-built `dist/` without `VITE_VAPID_PUBLIC_KEY` failed `notifications.spec.ts`. That was a reviewer setup error; the re-run with the build inside the web server passed. |
| Architecture gate | — | not applicable: `context/architecture/model.c4` does not exist |

Manual rows pending (no device here): 2.5, 3.5, 4.5, 4.6. They are in the PR summary's QA brief.

## Implementer adaptations, judged
- **Chunked offline render** (`src/dograj/render.ts:77-100`): one `OfflineAudioContext` for the whole base. It suspends every 1 s and schedules the steps that start within the next 2 s. This yields a single continuous buffer on one timeline. Each step is scheduled at least 1 s before the render reaches it, whatever the step length, because a step starting at `s` is picked up at the first suspension `at > s - 2`. Note tails cross the suspensions because each note's start and stop are scheduled together. The e2e run proves it in Chromium. Accepted. See F5 for the iOS caveat.
- **Render or worklet failure shown as a microphone failure** (`src/dograj/session.ts:233-238`): not accepted, F1.
- **Extra `src/dograj/playback.ts`**: implements the plan's Critical Implementation Details ("playing an old take creates its own context inside the tap"), which named no file for it. The context is created and resumed synchronously (`playback.ts`, top of `playTake`) and closed in `finally`. Accepted as an out-of-plan file.
- **v7 migration test pins** (`src/storage/db.test.ts`): the three v6 tests now run on `migrations.slice(0, 6)` with unchanged assertions. The fresh-DB expectations go 6 → 7 and list the two new stores. New tests cover v6 → v7 with existing rows and a v6 build opening a v7 database. Nothing weakened. Accepted.
- **Own fake-mic WAV in e2e** (`e2e/dograj.spec.ts:13-36`): 8 s of silence plus 40 s of 440 Hz, written to an `os.tmpdir()` folder, the same technique as `e2e/graj.spec.ts`. Accepted.

## Findings

### F1 — A backing or recorder failure is reported to the player as a microphone failure
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/dograj/session.ts:233-238; src/dograj/DograjScreen.tsx:338-342
- **Detail**: When `render` or `loadWorklet` throws, the session sets `phase: 'mic-failed', micError: 'other'`. The screen then shows "Nie udało się włączyć mikrofonu. Spróbuj jeszcze raz." (`src/played-minutes/copy.ts:21`), but the microphone opened fine. On a browser without `AudioWorklet` or `OfflineAudioContext.suspend` (older iPhones and Android WebViews) this fails every time. The player is told to retry a microphone that works and is never told that recording is unavailable on the device. The plan maps only a refused or missing microphone to the F-01 words.
- **Fix**: Give the prepare step its own end state, e.g. phase `prepare-failed`, with its own Dograj copy line saying the recording could not be prepared on this phone. Show it in the same alert slot with "Nagrywaj" back, and add a session test (render rejects → the new phase, mic and context released) and a screen test for the text.
- **Decision**: FIXED (9dd3c3b) — verified r2; one unambiguous fix; the current message sends the player in the wrong direction.

### F2 — Skończ or leaving during "Przygotowuję podkład…" gives no feedback, keeps the microphone open and ends on an empty screen
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/dograj/session.ts:149-159 (`requestEnd` only sets a flag when `recording` is null), :224-244; src/dograj/DograjScreen.tsx:263, :327-334, :344-367
- **Detail**: Before the recording exists, `requestEnd` sets `endRequested` and nothing else. The phase stays `preparing`, "Skończ" stays enabled and does nothing visible, and the mic stream (once granted) plus the context stay alive until the full offline render finishes (seconds on a low-end phone). The same holds after unmount, which leaves the browser's mic indicator on after the player has left the screen. The session then ends with `phase: 'done', result: null`. The screen's `finished` view shows no status line and only "Nagraj jeszcze raz", while the setup controls are hidden.
- **Fix**: In `requestEnd` with no recording, set `phase: 'finishing'` at once (Skończ disables). In `run`, check `endRequested` right after `await micPromise` and release before starting the render. Have the screen treat a session that ends with `result: null` as a cancel and return to the setup view (the same as "Nagraj jeszcze raz"). Add a session test (stop during preparing → finishing, mic stopped before the render resolves) and a screen test.
- **Decision**: FIXED (9dd3c3b) — verified r2; one unambiguous fix in the files the increment owns.

### F3 — A take shorter than the count-in also skips the played-minutes save
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: src/dograj/session.ts:166-170
- **Detail**: The plan's end order puts "count minutes and save the PlaySession" before "save the take" and says the PlaySession is saved even when the audio write fails. For a too-short take, `complete` returns before counting. Such a take is at most one bar of count-in, which the gate treats as the room floor, so the count would be about 0 anyway.
- **Fix**: none needed.
- **Decision**: ACCEPT — no minutes are lost in practice; the plan does not address the too-short case for minutes.

### F4 — Latency fallback applies only when neither latency is reported
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: src/dograj/audio/recorder.ts:92-97
- **Detail**: `alignMs` = output latency (`outputLatency`, else `baseLatency`) + mic input latency. The 120 ms fallback applies only when both are missing. If a browser reports only one, the other counts as 0. This matches the plan's wording ("a fixed fallback when the browser reports neither"). Real alignment is Manual 2.5 / 4.6.
- **Fix**: none; revisit with device data (plan-brief open risk: cross-correlate the count-in later).
- **Decision**: ACCEPT — as planned; `alignMs` is stored per take and correctable.

### F5 — The chunked render depends on `OfflineAudioContext.suspend`
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/dograj/render.ts:89-98
- **Detail**: The adaptation is sound (see above), but it adds a dependency on `suspend()` that a single up-front schedule would not have. A suspension that rejects is swallowed (`.catch(() => {})`), which would give a silent tail instead of an error. Where `suspend` is missing, the render throws and the player lands in F1's path. iPhone behaviour is covered by Manual 4.5.
- **Fix**: none in this round; F1's distinct message covers the failure case.
- **Decision**: ACCEPT — deliberate performance adaptation; verified in Chromium e2e; device check pending.

### F6 — The context is closed at once after the base is stopped, with no ramp
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Pattern Consistency
- **Location**: src/dograj/session.ts:136-146
- **Detail**: Graj delays its close (`CLOSE_DELAY_MS`) so the stop ramp is not cut. Dograj stops the base buffer source and closes the context immediately, so a click may be audible at Skończ. It does not affect the recorded layer.
- **Fix**: none unless a click is heard on a device.
- **Decision**: ACCEPT — cosmetic; check during Manual 4.5.

### F7 — An unrelated unit test is flaky under full-suite load
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: src/practice-time/PracticeTimeCard.test.tsx:73
- **Detail**: `expect(hasUnsavedWork()).toBe(false)` runs right after `findByText`. Under a loaded full run the unsaved-work release had not landed yet. The file is not in this diff and passes alone 3 runs out of 3.
- **Fix**: outside this change (wrap the assertion in `waitFor`); a separate test-stability fix.
- **Decision**: ACCEPT — out of scope of this change.

## Guards
- `manual-pending`: 2.5, 3.5, 4.5, 4.6.
- `out-of-plan-files`: `src/dograj/playback.ts` (behaviour planned, file not listed).
- `adaptation`: chunked offline render (accepted); render or worklet failure mapped to mic-failed (F1, fixed in r2); v7 test pins (accepted); own fake-mic WAV in e2e (accepted).

## Round 2
Re-review of fix commit 9dd3c3b (evidence: `reviews/fix-r1.md`, which carries the baseline comparison: 844/844 on the full suite, and the red-first proof: 5 new tests fail with the fix reverted).
- F1 verified: a render or worklet failure now ends in a new phase `prepare-failed` (`src/dograj/session.ts:243-251`) with its own line "Nie udało się przygotować nagrywania na tym telefonie." in the alert slot, and "Nagrywaj" is back (`DograjScreen.tsx:265-270, 351-355`; `prepare-failed` is not a running phase). The tests assert the new phase, `micError` null, the mic stopped and the context closed for a render failure (`session.test.ts`), plus the alert text without "mikrofon" (`DograjScreen.test.tsx`).
- F2 verified: `requestEnd` while preparing sets `finishing` at once, so Skończ disables. `run` releases right after the mic opens when the end was requested, so no render runs and the mic stops. The mic-error and render-error paths also end as a cancel. The screen treats `done` with `result: null` as a cancel and shows the setup view. The tests assert that `render` is never called, the mic is stopped, the context is closed and the screen returns to "Nagrywaj".
- Re-run (phases 3 and 4, plus the build): `vitest run src/dograj` 66/66; `pnpm typecheck` exit 0; `pnpm lint` exit 0; `pnpm build` exit 0, worklet still in `dist/sw.js`. The full suite and e2e were not re-run: `fix-r1.md` records the baseline comparison, and the fix touches no route or e2e flow.
- Regression sweep: the fix stays inside `src/dograj/` (session, screen, copy, their tests) plus `fix-r1.md`. No ACCEPT finding's code was touched: `release()` (F6), the too-short branch (F3) and the render (F5) are unchanged.
