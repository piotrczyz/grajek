<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Zagraj odpowiedź

**Plan**: context/changes/zagraj-odpowiedz/plan.md   **Scope**: full plan (increment 1, phases 1-3)   **Date**: 2026-12-08
**Round**: 2   **Verdict**: APPROVED   **Findings**: 6

Base: `feat/podpowiedz-dzwiekow-do-akordu/1` (stacked on S-02). Diff: 16 code files (+~540 lines incl. tests), README, change folder. Not bug mode; no `context/architecture/` (architecture gate not applicable).

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS |
| Pattern Consistency | PASS |
| Success Criteria | PASS |

## Plan adherence (summary)
Every planned file is in the diff and every contract clause matches: `phraseForBar` takes the chord at each onset's own step (`src/graj/answer/phrase.ts:42`), stays in MIDI 67-79 (`phrase.ts:12-13`), ends on a chord tone (`phrase.ts:46-47`); 12 rhythms of 3-5 onsets with a rest (`src/graj/answer/rhythms.ts:6-19`); `setGame` adopted at the bar line, call first, lead only in call bars, game-off output unchanged and `random` not consumed when off (`src/graj/music/sequencer.ts:219-232`); `'lead'` voice through the existing `plucked` path, master gain untouched (`src/graj/audio/voices.ts:32,187-189`); engine `setGame`/`onTurn` change-only with current value on subscribe (`src/graj/audio/engine.ts:95-98,135-138`); session `game` state, no-op after end, saved record unchanged (`src/graj/session.ts:163-167,263-267`); button with `aria-pressed`, `role="status"` line with `answer-turn`, not in the ended view (`src/graj/GrajScreen.tsx:249-268`); copy test forbids judging words; e2e test and README sentence present. Minor, acceptable departures: the plan's "game-aware variant of `stepEvents`/`soundingAt`" is realised by driving `createSequencer` in the level test (the plan allowed "or option"); the comp is not trimmed in call bars (plan: "if needed"; the level bound holds without it).

## Findings

### F1 — Toggling the game off and on within one bar shows "Posłuchaj…" during the player's answer bar
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: `src/graj/session.ts:263-267`, `src/graj/session.ts:163-167`, `src/graj/audio/engine.ts:95-98,135`
- **Detail**: `session.setGame(true)` always sets `game.turn = null` (rendered as "Posłuchaj…"). The sequencer adopts the game flag only at the bar line (`sequencer.ts:219-230`), so an off→on toggle inside one bar leaves its `turn` unchanged; the engine reports turns on change only, so it never re-reports. If this happens in an answer bar, the screen says "Posłuchaj…" for the rest of that bar while the app is silent and it is the player's turn (up to ~3 s). A child double-tapping the toggle is a realistic trigger. No test covers it.
- **Fix**: In `engine.setGame`, forget `lastTurn` (reset to a sentinel) so the next scheduled step re-reports its turn, and add a test (engine or session) that game on → answer bar → `setGame(false)` → `setGame(true)` in the same bar ends with `game.turn === 'answer'` after the next tick.
- **Decision**: FIXED (356ca67) — verified r2: `engine.setGame` marks the turn stale so the next scheduled step re-reports it (`src/graj/audio/engine.ts:96,137-141`); the session's `onTurn` handler then replaces the `null` it set with the real turn. New test `engine.test.ts:137-152` asserts the re-reported 'answer' after off→on in one bar (red-first recorded in `fix-r1.md`).

### F2 — Level test exercises only 3 of the 12 rhythms
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: `src/graj/music/level.test.ts:27-52`
- **Detail**: The game-on case uses constant `random` values 0.1/0.5/0.9, so `pick(RHYTHMS, …)` only ever selects three rhythms; the 5-onset rhythms are not checked against the 2x bound. Reviewer probe (temporary, uncommitted test, deleted after the run): a seeded LCG over 60 seeds × 12 keys × every style, 4 progression lengths each, with the game on — 0 failures of "no silent step, loudest/quietest <= 2". The bound holds today; the test is weaker than its name.
- **Fix**: Optional hardening: drive the game-on level case with a seeded PRNG over many seeds, or iterate every rhythm index.
- **Decision**: ACCEPT — bound verified by the probe; coverage hardening can ride along with any later touch of the test.

### F3 — Circular import between sequencer and phrase generator
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Architecture
- **Location**: `src/graj/music/sequencer.ts:9`, `src/graj/answer/phrase.ts:7-8`
- **Detail**: `sequencer.ts` imports `phraseForBar`; `phrase.ts` imports `chordAt`/`stepsPerBar` from `sequencer.ts`. Safe today because both sides use the imports only inside functions; fragile if either gains a top-level use.
- **Fix**: If it ever bites, move `chordAt`, `stepsPerBar` and `SequenceConfig` into a shared module.
- **Decision**: ACCEPT — works, build and tests green; no top-level use on either side.

### F4 — First "Posłuchaj" assertion in the e2e test is satisfied before any call bar
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: `e2e/graj.spec.ts:174`
- **Detail**: Right after the toggle the turn is `null`, which already renders "Posłuchaj…", so the first assertion proves nothing about the first call. The following "Twoja kolej" → "Posłuchaj" assertions do prove the alternation.
- **Fix**: None needed; alternation is covered by the next two assertions and the unit tests.
- **Decision**: ACCEPT — the criterion (alternation visible end to end) is met.

### F5 — Toggle button changes its label and also carries `aria-pressed`; live region mounts with its content
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Pattern Consistency
- **Location**: `src/graj/GrajScreen.tsx:250-264`
- **Detail**: A screen reader announces e.g. "Koniec zabawy, pressed"; ARIA practice is a stable label with `aria-pressed`, or a changing label without it. The `role="status"` paragraph is inserted together with its first text, which some screen readers do not announce (later text changes are announced).
- **Fix**: Optional: keep one of the two toggle signals; render the status container always and change only its text.
- **Decision**: ACCEPT — both label texts and `aria-pressed` are what the plan specified (Phase 2 item 3); the primary users are sighted children.

### F6 — Phrase rhythm filter assumes a bar of at least 8 steps
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: `src/graj/answer/phrase.ts:31`
- **Detail**: `rhythm.filter(step < perBar)` could leave fewer than 3 onsets for a piece shorter than 4/4; every current piece is 4/4 (`DEFAULT_PIECE`), and `rhythms.ts` documents the 4/4 assumption.
- **Fix**: None now; revisit if a non-4/4 piece is added.
- **Decision**: ACCEPT — no such piece exists; new pieces are out of scope.

## Success criteria
| # | Command / check | Result |
|---|---|---|
| 1.1, 2.1, 3.3 | `pnpm exec vitest run --reporter=json` (full suite, includes `src/graj/answer`, `src/graj/music`, `src/graj`) | PASS — 868/868 tests, 255 suites, 0 failed |
| 1.2 | level test with the game on (in the suite above) | PASS; reviewer probe over 60 seeded sequences per style/key also 0 failures (F2) |
| 1.3, 2.2 | `pnpm lint` / `pnpm typecheck` | PASS / PASS (exit 0) |
| 3.2 | `pnpm build` | PASS (exit 0, PWA precache generated) |
| 3.1 | `pnpm test:e2e` (temporary config on port 4184 with `--port 4184 --strictPort`, deleted after) | PASS — 23/23, including the new answer-game test |

Manual rows (pending, for the preview / a phone): 1.4 phrase audible but not harsh; 2.3 button and turn line fit at 360 px without pushing Stop off the first screen (diff evidence: `min-h-14` button plus two text lines above the hint panel; not measurable from the diff); 3.4 minutes do not grow from the app's phrase with a silent player; 3.5 the game feels like a conversation, not a test. No `[x]` manual row (no blind signing).

## Judging-copy check
No judging word in any game text: `copy.ts:22-26` and the rendered screen (the only matches of dobrze/źle/brawo/błąd/punkt/wynik/poprawn under `src/graj` and `e2e` are the regex literals in the tests). The game never listens to or reacts to the answer (no microphone path touched; `played-minutes` untouched).

## Round 2
Re-review of fix commit 356ca67 (scoped to F1, per `reviews/fix-r1.md`). The fix stays inside the increment's files (`src/graj/audio/engine.ts`, `src/graj/audio/engine.test.ts`); no ACCEPT finding was touched. Re-ran the Phase 2 criteria and the build: `pnpm exec vitest run src/graj` -> 11 files, 172 tests passed; `pnpm lint`, `pnpm typecheck`, `pnpm build` exit 0. Full suite taken from `fix-r1.md` (869/869, baseline 868 + 1 new test). e2e not re-run (no screen or flow change). Verdict: APPROVED; client-facing text unchanged apart from the status line.
