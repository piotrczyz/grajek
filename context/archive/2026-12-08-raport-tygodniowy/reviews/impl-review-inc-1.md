<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Raport tygodniowy

**Plan**: context/changes/raport-tygodniowy/plan.md   **Scope**: increment 1 (phases 1-3, full plan)   **Date**: 2026-12-08
**Round**: 1   **Verdict**: APPROVED   **Findings**: 4

Base: `feat/migawka-po-graniu/1` (stacked on S-04). Diff: `git diff feat/migawka-po-graniu/1...HEAD`, 15 code files (~1060 lines incl. tests), README, change folder. Not bug mode. No `context/architecture/` model, so no boundary gate.

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS |
| Pattern Consistency | PASS |
| Success Criteria | PASS |

## Plan adherence (evidence)
- `weekSessions(when)` added to `PlaySessionStore` (`src/played-minutes/playSessionStore.ts:44-45`), sharing `readWeek` with `sumWeek` (`:76-88`, `:121-123`); other methods unchanged. Fakes updated with `[]` only (`src/graj/session.test.ts:96`, `src/played-minutes/PlayedMinutesCard.test.tsx:89`).
- `types.ts` matches the contract (JSON-safe, no text).
- `buildWeeklyReport.ts`: `reportWeeks` from local date parts (`:21-26`); week / quiet / null (`:115`); `playedMs` over all sessions, distinct days (`:85-90`); instruments in first-played order (`:118-124`); tempo from v1 snapshots, main BPM by most played time (`:39-53`, `:126-135`); notes weighted by share x playedMs with the 3% threshold and range (`:55-83`); change only with a non-empty week before, tempo delta 0 when either side lacks tempo, new notes only when both described (`:139-156`); suggestion order uncertain -> try-graj (no snapshots) -> other-tempo (+10, else -10 clamped) -> other-style (`:92-103`), equivalent to the plan's order.
- `copy.ts`: labels, row presence rules, genitive date ranges (`:42-50`), day plural (`:53-55`; at most 7 days, so no 12-14 case), change thresholds 60 s / tempo != 0 / up to 3 new notes / "Podobnie jak tydzień wcześniej" (`:77-93`), marker reused from `PROGRAM_NOTE`.
- `WeeklyReportCard.tsx`: region labelled "Raport tygodnia" (`:46-49`), labels `text-xl` (20 px), values `text-2xl` (24 px), white on the screen's blue, nothing while loading / on failure / for null, store and clock captured once (`:21-22`) with a cancel flag on unmount (`:26-38`).
- `StartScreen.tsx`: card after the log link, test-only `reportStore` / `now` props.
- E2E spec: fixed Wednesday clock, IndexedDB seeding, week report, quiet sentence, no card, entries and link working.
- Harmless extras: exported `weekStartKey`, `weekDatesLabel`; the Dźwięki text names up to three most-used notes (wording not fixed by the plan).

## Owner constraints
No network, analytics, language model, ranking, streak, badge or comparison with other players anywhere in the code diff (searched for `fetch`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, URLs; ranking/streak words occur only in the plan and in the forbidden-word list of `copy.test.ts`). S-10 not built. Nothing new is stored; no migration.

## Success criteria
| # | Command | Result |
|---|---|---|
| 1.1, 2.1, 3.1 | covered by the full run below (`src/weekly-report`, `src/start`, `playSessionStore.test.ts`) | PASS |
| 1.2, 3.2 | `pnpm exec vitest run --reporter=json` | PASS — 907/907 tests, 280 suites, 0 failed |
| 1.3, 2.2, 3.2 | `pnpm exec tsc -b` (exit 0), `pnpm lint` (exit 0) | PASS |
| 3.2 | `pnpm build` (with the test VAPID key from `playwright.config.ts`) | PASS — exit 0 |
| 3.3 | `playwright test` with a temporary uncommitted config on port 4185 (`vite preview --port 4185 --strictPort`), deleted afterwards | PASS — 26/26, incl. the 3 weekly-report tests and the Graj, snapshot and practice-log specs |
| 3.4, 3.5 | Manual | pending (real phone, real week) -> `manual-pending` |

Diff evidence for the Manual rows: the quiet sentence (`copy.ts:19`), the program marker on every card, no colour classes that carry meaning (`WeeklyReportCard.tsx:49-60`). Rows 3.4 and 3.5 stay `[ ]` (commit b6f27e4), so no blind signing.

## Findings
### F1 — A throw inside the report build is not caught
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/weekly-report/WeeklyReportCard.tsx:28-35
- **Detail**: `.then(onFulfilled, onRejected)` catches only read failures; if `buildWeeklyReport` threw on a malformed v1 snapshot the rejection would be unhandled. The card still renders nothing (the contract), so the only effect is a console error; snapshots are written by the S-04 code with a fixed shape.
- **Fix**: Wrap the build in try/catch or add a trailing `.catch` when the card is next touched.
- **Decision**: ACCEPT — visible behaviour matches the contract; no input from the app's own writes reaches it.

### F2 — The "no report" e2e check has no settle point
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: e2e/weekly-report.spec.ts:106
- **Detail**: `toHaveCount(0)` can pass before the asynchronous read finishes, so it would not catch a late-appearing card. The same case is asserted deterministically in `WeeklyReportCard.test.tsx` with an awaited fake store.
- **Fix**: Assert after a settle signal if the spec is extended.
- **Decision**: ACCEPT — covered at unit level; weaker, not flaky.

### F3 — `weekSessions` tests nested in the `previousSnapshotSession` describe
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Pattern Consistency
- **Location**: src/played-minutes/playSessionStore.test.ts:197
- **Detail**: The new `describe('weekSessions')` sits inside `describe('previousSnapshotSession')`; tests run and pass, only the grouping is off.
- **Fix**: Move it to the top level the next time the file changes.
- **Decision**: ACCEPT — cosmetic.

### F4 — "mniej grania o N minut" after a weaker week
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: src/weekly-report/copy.ts:81
- **Detail**: A smaller week is stated as a fact ("mniej grania o 5 minut"). No judging or pressure words, and the grid test guards that, but tone is a human judgement.
- **Fix**: none in code; Manual 3.4 checks it reads as a description.
- **Decision**: ACCEPT — recorded in plan-brief "Open risks & assumptions" ("Less playing than the week before is shown as a fact").
