<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Dograj się do cudzego nagrania

**Plan**: context/changes/dograj-sie-do-cudzego-nagrania/plan.md   **Scope**: full plan (increment 1, phases 1-4)   **Date**: 2026-12-08
**Round**: 2   **Verdict**: APPROVED   **Findings**: 7

Diff: `git diff feat/dograj-sie-do-podkladu/1...HEAD` (stacked on S-06). 29 files, +2347/-60; code part about 25 files, so Step 2 ran two read-only evidence subagents (sonnet): plan drift and safety/quality. The reviewer verified the decisive findings in the code.

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS |
| Pattern Consistency | PASS |
| Success Criteria | PASS |

## Success criteria run (round 1)
| Check | Command | Result |
|---|---|---|
| Typecheck | `pnpm typecheck` | PASS (exit 0) |
| Lint | `pnpm lint` | PASS (exit 0) |
| Build | `pnpm build` | PASS (PWA generateSW, 16 precache entries) |
| Unit suite (1.1-1.3, 2.1-2.4, 3.1-3.2, 4.1) | `vitest run --reporter=json` | 899/900 passed; the one failure, `src/instruments/InstrumentsCard.test.tsx` "holds a reload onto a new version while the add form is open…", is outside the diff and passes in isolation (10/10), see F6 |
| E2E (4.3) | `playwright test` on port 4186 (temporary uncommitted config, build inside the web server command) | PASS, 23/23, including `e2e/dograj-track.spec.ts` and the unchanged `e2e/dograj.spec.ts` |
| Architecture gate | — | SKIPPED: no `context/architecture/model.c4` |

Manual rows 2.6, 3.4, 4.4, 4.5 are `[ ]` and need real phones; they go to the `manual-pending` guard and to the QA brief. No `[x]` Manual row exists, so there is no blind signing.

## Plan adherence summary
Every contract item of Phases 1-4 matches the code (evidence agent 1, spot-checked):
- the track model and limits (`src/dograj/track.ts`);
- the additive v8 stores (`src/storage/migrations.ts`) and `TrackStore` with one transaction for save and for remove across the four stores (`src/dograj/trackStore.ts:80-93`);
- import order size → decode → length → save, with a byte copy before decoding (`src/dograj/importTrack.ts`);
- the WAV encoder (`src/dograj/wav.ts`);
- `prepareBase` and `countInMsOf` (`src/dograj/base.ts`), used by the session, playback and the mixdown;
- the mixdown at 22 050 Hz mono, with the layer at `start(0, alignMs/1000)` like `playMix`, the lead skipped for a track, and the expected `exportFileName`;
- `shareFile`, with `shareCardImage` delegating and its tests unchanged;
- the copy, and the screen contract: default "Do podkładu" with no extra list items, hidden `accept="audio/*"` input, "Wczytuję…", `role="alert"` errors, locking while recording, inline delete confirmation that names the takes.

The S-06 tests were adapted only for the `render` → `prepare` rename, and the v7 migration tests are pinned to `migrations.slice(0, 7)`. No assertion was weakened.

The iOS gesture rules hold:
- `record()` (`DograjScreen.tsx:234-260`) calls `start` synchronously, and `startTake` opens the context and the mic before its first await.
- `sendExport` (`:357-363`) calls `share` directly with a prebuilt `File`.

Unplanned additions are small and justified: `TrackStoreError`, the `PlayDeps` third parameter of `playTake`, and `data-testid="track-file"` on the input.

## Findings
### F1 — "Wyślij plik" can send the previous take's audio after "Nagraj jeszcze raz"
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/dograj/DograjScreen.tsx:262-268 (`again`), :343-355 (`prepareExport`), :642 (`shareControl('current', …)`)
- **Detail**: The share state of the take just recorded is always keyed `'current'`, and `again()` does not reset `exporting` (`setExporting` is only called at :344, :352, :354, :360, :361). A take A is prepared ("Udostępnij" → "Wyślij plik" shown) but not sent. The player records again, and take B finishes. Take B's share control then reads `exporting.id === 'current'` with `status: 'ready'` and offers "Wyślij plik" with take A's WAV. A friend receives the wrong recording, with no sign of it on the screen. The same happens when A's prepare is still running: its late resolution passes the `now?.id === id` guard and sets the old file as ready for B. Export is a core deliverable of this slice (F3 hand-over), so the dimension is FAIL (non-critical).
- **Fix**: key the just-recorded take's share control by its take id (`view.take.id`) instead of `'current'`, or call `setExporting(null)` in `again()` and on a new `record()`. Add a screen test: prepare the share of take A, record take B, then assert that B's control shows "Udostępnij" (not "Wyślij plik") and that the shared file comes from B.
- **Decision**: FIXED (b6bb798) — verified r2

### F2 — `trackStore.remove` collects delete promises without handlers until the cursor loop ends
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/dograj/trackStore.ts:83-92
- **Detail**: If one request fails mid-loop, the transaction aborts and the next `cursor.continue()` throws. The earlier promises in `work` then reject unhandled, which only adds console noise. The data stays consistent, because the transaction aborts as a whole, and the screen refreshes both lists on either outcome (`DograjScreen.tsx:335-339`).
- **Fix**: optionally attach `.catch(() => {})` to the queued requests, or await them inline.
- **Decision**: ACCEPT — atomicity holds; this only affects how a rare failure is reported.

### F3 — Negative `alignMs` would make the mixdown throw
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/dograj/mixdown.ts (layer `start(0, alignSeconds)`)
- **Detail**: `start(0, negative)` throws a RangeError. However, the recorder only produces a non-negative `alignMs` (`recorder.ts` `positive()`), and any throw maps to the share-failed message.
- **Fix**: none needed.
- **Decision**: DISMISS — this cannot happen with takes this app records, and the failure is handled.

### F4 — Peak memory is about twice a decoded track while the lead is prepended
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/dograj/base.ts (`prepareBase`, track branch)
- **Detail**: The decoded buffer and the lead+track copy are alive together. For a 5-minute stereo track that is about 2 × 106 MB.
- **Fix**: none in this slice; it is bounded by `MAX_TRACK_MS` (plan Performance Notes).
- **Decision**: ACCEPT — this is the deliberate 5-minute cap (brief, "Import limits"); real-phone behaviour is checked under manual criterion 4.4.

### F5 — Test fakes live in the tests, not in `audio/fakeAudio.ts`
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: src/dograj/base.test.ts, src/dograj/mixdown.test.ts
- **Detail**: The plan's Testing Strategy says `fakeAudio.ts` gains `decodeAudioData` and offline rendering. The tests use local fakes instead. Behaviour and coverage are unaffected.
- **Fix**: none.
- **Decision**: ACCEPT — this is a test-organisation detail with no contract impact.

### F6 — `InstrumentsCard.test.tsx` failed once under full-suite load
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: src/instruments/InstrumentsCard.test.tsx ("holds a reload onto a new version while the add form is open, until the instrument is saved")
- **Detail**: The file is outside the diff. It passes in isolation (10/10). This is a load-sensitive test like the known `PracticeTimeCard.test.tsx:73` flake.
- **Fix**: none in this change; candidate for a test-hardening issue.
- **Decision**: ACCEPT — not caused by this increment.

### F7 — Deleting a recording does not stop a running playback of a take over it
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/dograj/DograjScreen.tsx:332-340 (`removeTrack`)
- **Detail**: `remove` stops playback of the deleted take (:299), but `removeTrack` does not stop a playing take recorded over the deleted track. The audio already playing finishes from its own buffers. The playing take disappears from the list after the refresh.
- **Fix**: optionally call `stopPlayback()` in `removeTrack` when the playing take is over that track. It can be folded into F1's fix round.
- **Decision**: FIXED (b6bb798) — verified r2 (folded into the F1 round; originally ACCEPT)

## Round 2
Re-review of fix commit `b6bb798`. The evidence is in `reviews/fix-r1.md`: red-first proof, full suite 901/901, typecheck, lint and build all exit 0.
- **F1, verified.** `resetExport()` bumps `exportSeq` and clears `exporting`. `record()` and `again()` both call it, and `prepareExport` drops a late result whose sequence is stale. The new test "does not offer an earlier take file after recording again" prepares take A, records take B, and asserts that "Wyślij plik" is absent and that the shared file is B's (`grajek-2026-12-07-gitara.wav`). Without the fix, that absence assertion fails, so the test asserts the reported behaviour.
- **F7, verified.** `removeTrack` stops playback when the playing take was recorded over the deleted track.
- **Regression sweep.** The fix touched only `DograjScreen.tsx` and `DograjTrackScreen.test.tsx`, both owned by this increment. The ACCEPT/DISMISS findings F2-F6 were not touched.
- **Re-run.** `vitest run src/dograj` gave 117/117 (criteria 3.1-3.2); `pnpm typecheck`, `pnpm lint` and `pnpm build` all exit 0. The full suite and e2e were not re-run: `fix-r1.md` carries the full-suite baseline, and the fix does not change the e2e flow.
