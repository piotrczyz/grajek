<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Migawka po graniu

**Plan**: context/changes/migawka-po-graniu/plan.md   **Scope**: increment 1 (phases 1-4, full plan)   **Date**: 2026-12-08
**Round**: 2   **Verdict**: APPROVED   **Findings**: 8

Base: `feat/graj-z-podkladem/1` (stacked on slice S-01); diff `git diff feat/graj-z-podkladem/1...HEAD`, 39 code files, +2088/-10 (src, e2e, README). Two read-only evidence passes (plan drift; safety/quality/patterns) were run; every finding below was checked against the code by the reviewer.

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
| 1.1, 2.1, 3.1, 4.1, 3.2, 4.2 (unit, full suite once) | `pnpm vitest run --reporter=json` | PASS, 859/859 tests in 267 suites, 0 failed |
| 1.2, 2.2, 3.3, 4.2 typecheck | `pnpm typecheck` (`tsc -b`) | PASS, exit 0 |
| 1.2, 2.2, 3.3, 4.2 lint | `pnpm lint` | PASS, exit 0 |
| 4.2 build | `pnpm build` | PASS, exit 0 (PWA `dist/sw.js` generated) |
| 4.3 e2e | `playwright test` with a temporary uncommitted config on port 4181 (deleted afterwards) | PASS, 23/23, including both new snapshot tests, the practice-log specs and `spike-nuty-narrow` |
| 4.4-4.6 Manual | real phone, real instrument, greyscale | pending (manual-pending guard, QA brief) |

Architecture gate: `context/architecture/model.c4` does not exist; gate not applicable.

Not-doing list verified: no change under `src/spike-nuty/**`, `src/storage/**`, `package.json` or the lockfile; no network API in `src/snapshot/`.

## Findings

### F1 — The minutes save now waits on an IndexedDB lookup at the end of the session
- **Severity**: WARNING
- **Impact**: MEDIUM
- **Dimension**: Safety & Quality
- **Location**: src/graj/session.ts:185-218, :246; src/played-minutes/playSessionStore.ts:92-114
- **Detail**: Before this change `end()` issued `store.save` synchronously (base `session.ts`, `persist(...)` inside `end()`). Now `end()` calls `void buildAndSave(...)`, which first awaits `store.previousSnapshotSession(...)` and only then calls `persist`. The lookup is a backward cursor walk that, when no earlier snapshot of the instrument exists (every first session per instrument), visits and clones the whole store. On the page-hidden path (`listener.ts` `onPageHidden` → `finalize` → `end`) a mobile browser may freeze or discard the page before the read finishes, so the minutes (the F-01 metric) can be lost where they used to be saved. A lookup that never settles leaves the record unsaved and the screen on "saving". The plan requires "a failed previous-session lookup never blocks the save" and "minutes are saved exactly as today"; the logic degrades on rejection but not on delay.
- **Fix**: Start the previous-session lookup when the session starts (it only needs the instrument and "before now"), keep its result in a variable, and at `end()` build the snapshot synchronously with whatever has settled (no comparison when it has not) and `persist` in the same tick, keeping the single `put`; add a session test where the lookup never settles and the record is still saved.
- **Decision**: FIXED (0e9005f) — verified r2; one unambiguous fix that keeps the plan's single-put Consult decision and restores the synchronous save.

### F2 — A throw in the note collector would escape into the F-01 listener poll
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/graj/session.ts:266; src/played-minutes/listener.ts:173
- **Detail**: `onFrame: (frame, heard) => noteCollector.push(frame, heard)` runs inside the listener's `poll`, before `emit()`. `push` can call `segment` (spike code) on a flush; if it throws, `emit()` is skipped on that tick and on every following flush tick, so the live minutes display stops updating while the snapshot path is the one that failed. The plan's design rule is that the snapshot never affects the minutes path (F-01 contract unchanged), and `end()` already guards `finish()` with try/catch for the same reason.
- **Fix**: In the session's `onFrame` wrapper catch any throw from `noteCollector.push`, stop feeding the collector after the first throw and treat the note summary as `null` at the end; add a test with a throwing collector/segment showing the listener keeps emitting.
- **Decision**: FIXED (0e9005f) — verified r2; mirrors the existing guard around `finish()`.

### F3 — Relative minor names are wrong for E-dur and H-dur
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/snapshot/copy.ts:60-62 (`scaleText`)
- **Detail**: The minor name is `pitchClassName((tonic + 9) % 12).toLowerCase()`, and the shared root table spells black keys with flats (`Des`, `Es`, `As`, `B`). E-dur therefore shows "E-dur (des-moll)" instead of "E-dur (cis-moll)" and H-dur shows "H-dur (as-moll)" instead of "H-dur (gis-moll)"; Fis-dur gives "es-moll" (conventional: dis-moll). A musician reads this as a wrong statement on a card whose risk is "a wrong description reads as a judgement"; E-dur is a common key for strings and flute.
- **Fix**: Use a dedicated relative-minor name table indexed by tonic (`a, b, h, c, cis, d, dis, e, f, fis, g, gis`) in `scaleText` and assert E-dur → "cis-moll" and H-dur → "gis-moll" in `copy.test.ts`.
- **Decision**: FIXED (0e9005f) — verified r2; one unambiguous data fix.

### F4 — A forced 30 s flush counts as a phrase
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: src/snapshot/noteCollector.ts:93, :116-117
- **Detail**: 60-90 s of uninterrupted playing meets `MIN_PHRASES` (3) without any real pause, and a note held across the 30 s boundary is split in two events. This is exactly the plan's rule ("a flush that yields at least one kept event counts as one phrase"), so it is not drift; it weakens the phrase criterion a little.
- **Fix**: none now; worth a line in the T2 evidence notes when the thresholds are retuned.
- **Decision**: ACCEPT — matches the plan's Critical Implementation Details; thresholds are explicitly guesses until T2.

### F5 — The previous-session lookup is unbounded when nothing matches
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/played-minutes/playSessionStore.ts:92-114
- **Detail**: Correct (byDay descending, strict `<` on `startedAt`, newest wins, only IDB promises awaited inside the transaction), but O(n) over the store when no earlier v1 snapshot of the instrument exists. Fine at the expected size (hundreds of records); F1's fix also moves it off the end path.
- **Fix**: none now.
- **Decision**: ACCEPT — plan's Performance Notes accept one backward walk per session.

### F6 — The wake lock is not re-acquired after the page returns to the foreground
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/snapshot/keepScreenOn.ts:10-34
- **Detail**: Best-effort request and release on unmount are correct and every promise is handled; the browser drops the lock when the page is hidden, so after a tab switch the card no longer keeps the screen on. The criterion (4.4) is about the card staying readable on a stand, which this covers.
- **Fix**: none now.
- **Decision**: ACCEPT — the plan's contract is best-effort; covered by manual row 4.4.

### F7 — Small gap-fills outside the plan's text
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Scope Discipline
- **Location**: src/snapshot/recognition.ts:16 (`OCTAVE_SUSPECT_EVENT_SHARE = 0.2`); src/snapshot/suggestion.ts:7 (`TEMPO_STEP = 10`, `other-tempo` suggests ±10 BPM within the Graj range); src/snapshot/fixtures.ts (test helper, not in the plan); README paragraph of 5 lines where the plan said "one line"
- **Detail**: Each fills a gap the plan left open (when an event counts as octave-suspect; which tempo to suggest) and stays in the one constants file or behind the planned `bpm?` field.
- **Fix**: none.
- **Decision**: ACCEPT — within the planned contracts; `fixtures.ts` raised as `out-of-plan-files`.

### F8 — Minor copy and accessibility notes
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Pattern Consistency
- **Location**: src/snapshot/copy.ts:100; src/snapshot/SnapshotCard.tsx:21-25
- **Detail**: "2 minuty" is hard-coded in the play-longer text while `SHORT_SESSION_MS` lives in `suggestion.ts`; the card appears after Skończ without `aria-live` or a focus move; long sentences are set at the 30 px extra-bold value size. Type-level import cycle `playSessionStore.ts` → `snapshot/types.ts` is type-only, as the plan intended.
- **Fix**: none now.
- **Decision**: ACCEPT — cosmetic, no behaviour or criterion affected.

## Round 2
Re-review of fix commit `0e9005f` against `reviews/fix-r1.md` (red-first proof and full-suite baseline 859 -> 861, 0 new failures, recorded there; not re-proved).
- F1: the lookup now starts in `startGraj` with `now()` as the bound (`src/graj/session.ts`, `previous` set in `.then`, rejection swallowed); `end()` calls `buildAndSave` synchronously and `persist` runs in the same tick, single `put` kept. Test "saves at once, without the comparison, when the previous-session lookup never settles" asserts `save` is called before any await. Verified.
- F2: `onFrame` wrapper catches a throw from `noteCollector.push`, sets `collectorFailed`, stops feeding; `buildAndSave` then uses `noteSummary = null`. Test with a throwing collector asserts `onFrame` does not throw, `push` is called once, the record is saved. Verified.
- F3: `RELATIVE_MINOR` table in `src/snapshot/copy.ts`; `copy.test.ts` asserts E-dur (cis-moll), H-dur (gis-moll), Fis-dur (dis-moll). Verified.
- Re-run (phases 2-3 criteria plus build): `pnpm vitest run src/snapshot src/graj src/played-minutes` PASS 234/234 in 25 files; `pnpm typecheck` exit 0; `pnpm lint` exit 0; `pnpm build` exit 0. E2E not re-run (no UI change; session path covered by unit tests).
- Regression sweep: the fix commit touches only `src/graj/session.ts`, `src/graj/session.test.ts`, `src/snapshot/copy.ts`, `src/snapshot/copy.test.ts` and `fix-r1.md`, all owned by the increment; no ACCEPT finding was touched.
