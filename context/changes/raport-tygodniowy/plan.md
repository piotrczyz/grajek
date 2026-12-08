# Raport tygodniowy — Implementation Plan

## Overview
Once a Monday-to-Sunday week has ended, the start screen shows a short progress report for that week, computed by rules on the phone from the stored play sessions and their snapshots (S-04): minutes played and on how many days, tempo, the notes used (one-note instruments only), what changed against the player's own week before, and one suggestion. It is clearly marked as written by a program, uses no language model, sends nothing off the phone and never compares the player with anyone else. A week without playing after a week with playing gets one neutral sentence, never pressure.

## Current State Analysis
- Every finished microphone session is one `PlaySession` record in the `playSessions` store with a `byDay` index (`src/played-minutes/playSessionStore.ts:13-27`, migration v6 `src/storage/migrations.ts:56`). Graj sessions add `instrument` and an optional `snapshot` (`:22-26`); sessions from the practice-log "Zagrane minuty" card have neither.
- The store already reads one Monday-to-Sunday week by `byDay` range (`sumWeek`, `playSessionStore.ts:74-83`) but only returns a sum; no method returns the records of a week. Week boundaries come from `weekDays` (`src/practice/week.ts:17-23`, local time, Monday first, DST-safe).
- The snapshot is stored as numbers and ids only (`src/snapshot/types.ts:68-74`): `tempo.mainBpm/minBpm/maxBpm`, `notes` as `described` (pitch classes with shares, `lowMidi`, `highMidi`, `scale`), `uncertain` or `minutes-only`. Texts are rendered at display time (`src/snapshot/copy.ts:1-5`), which this change follows.
- Reusable wording helpers exist: `minutesWord`, `playedLabel` (`src/played-minutes/copy.ts:276-290`), `pitchClassName`, `midiNoteName`, `keyName` (`src/graj/music/theory.ts`), tempo bounds `MIN_BPM`/`MAX_BPM` (`theory.ts:4-5`), the program marker `PROGRAM_NOTE` (`src/snapshot/copy.ts:11`) and the judging-word list of the snapshot copy test (`src/snapshot/copy.test.ts:6`).
- The start screen is the three entries and the "Dziennik ćwiczeń" link (`src/start/StartScreen.tsx:9-36`), rendered by `StartShell` for every route except `#dziennik` (`src/start/StartShell.tsx:31-52`). It holds no data today. `StartShell.test.tsx` runs against `fake-indexeddb`, so a card that reads the default store finds an empty database there.
- Fakes of `PlaySessionStore` live in `src/graj/session.test.ts` and `src/played-minutes/PlayedMinutesCard.test.tsx`; adding a method to the interface needs them updated (as S-04 did).
- E2E tests fix the clock with `page.clock.setFixedTime` (`e2e/weekly-goal.spec.ts:9`); the database is `grajek` (`src/storage/db.ts:20`).

## Desired End State
On the start screen, below the three entries and the "Dziennik ćwiczeń" link, a card "Raport tygodnia" appears whenever the last finished week (Monday to Sunday) had any played session. It shows the week's dates, the marker "Napisane przez program na Twoim telefonie", Zagrane (minutes and number of days), Tempo, Instrumenty, Dźwięki (or the program's sentence that it did not recognise them sure enough), Co się zmieniło (against the player's own week before) and one Na następny tydzień suggestion. When the last week had no playing but the week before it had, the card shows one neutral sentence instead. In every other case (a new player, two quiet weeks) nothing is shown. The entries, the log link, Graj, the snapshot and the practice log behave as before; nothing new is stored.

### Key discoveries
- One additive store method (`weekSessions`) reading the same `byDay` range as `sumWeek` gives a week's records with their snapshots; no migration, no new store (`playSessionStore.ts:74-83`).
- The report is a pure function of two weeks of records and is never stored, so its wording and rules can change freely and S-10 could rewrite the same numbers later (ADR 0005).

## What we're NOT doing
- No language model, no network, no server, no push notification: nothing leaves the phone (ADR 0005, owner direction on issue #26). S-10 is not built.
- No comparison with other players, no ranking, streak, score, points or badge (ADR 0002, PRD v2 US-06).
- No fourth start-screen entry, no settings, no history of past reports, no "new report" badge or dismiss state.
- No change to the snapshot, its stored shape, the Graj screen, the practice log, `src/spike-nuty/**`, the storage schema or dependencies.
- No per-instrument written pitch (S-02): notes are named at sounding pitch, as in the snapshot.

## Implementation Approach
A new domain folder `src/weekly-report/` mirrors `src/snapshot/`: JSON-safe report types, a pure builder over two weeks of `PlaySession` records, Polish copy rendered from the report, and one card component. The played-minutes store gets one read method. The card is placed on the start screen, after the log link, and loads asynchronously, so the entries render first and a read failure simply shows no card.

Chosen over: storing a report record per week (a new store and migration, a write path and a stale-state problem for no gain while the input is already on the phone); showing the report in the practice log (the preserved v1 screen, FR-010, and not the PRD v2 home the player opens) or on the Graj screen (seen only when starting to play); computing the report for the current, unfinished week (US-06: "when the week ends").

## Increments
| # | Name | Phases | Depends on | User-visible | Status | PR |
|---|---|---|---|---|---|---|
| 1 | Weekly progress report on the start screen | 1-3 | — | yes | in-progress | — |

## Critical Implementation Details
- **Which week.** `reportWeek(now)` = the Monday-to-Sunday week before the week of `now` (local time, built from local date parts like `weekDays`); `weekBefore` = the week before that. The report is the same all week and changes on Monday.
- **When a card shows.** `buildWeeklyReport(week, before)` returns `{kind: 'week', ...}` when the report week has at least one session; `{kind: 'quiet'}` when it has none and the week before has at least one; `null` otherwise.
- **Facts of a `week` report** (all from records of the report week): `weekStart` (`YYYY-MM-DD` of the Monday); `playedMs` (sum of all sessions, with or without snapshot); `daysPlayed` (distinct `day` values); `sessionCount`; `instruments` (distinct non-empty `instrument` values of Graj sessions, in first-played order); `tempo` from snapshots only: `{minBpm, maxBpm, mainBpm}` where `mainBpm` is the snapshot `tempo.mainBpm` with the most `playedMs`, or `null` without snapshots; `notes`: `described` when at least one snapshot is described, with `pitchClasses` (each pc weighted by `share × playedMs` across described snapshots, used when it carries >= 3% of the weight, sorted by weight, shares rounded to 0.01), `lowMidi` = min, `highMidi` = max; `uncertain` when no snapshot is described and at least one is uncertain; `none` otherwise (no snapshots, or minutes-only).
- **Change against the week before** (only when the week before has sessions, else `null`): `playedMsDelta`, `daysPlayedDelta`, `tempoDeltaBpm` (main BPM, 0 when either side has none), `newPitchClasses` (used this week and not in the week before, both sides described, else `[]`). Shown: minutes when |delta| >= 60 s, tempo when not 0, up to three new notes; nothing qualifies → "Podobnie jak tydzień wcześniej". No row at all when `change` is `null`.
- **Suggestion, first match wins:** notes `uncertain` → `closer-to-phone`; snapshots exist and all share one `mainBpm` → `other-tempo` with `bpm` = main + 10 when <= `MAX_BPM`, else main − 10 clamped to `MIN_BPM`; snapshots exist → `other-style`; no snapshots (only practice-log microphone sessions) → `try-graj` (an invitation to play with a backing track). Every suggestion is an invitation, none names a right or wrong.
- **Copy discipline.** Title "Raport tygodnia", subtitle with the dates in Polish genitive ("1–7 grudnia", "29 grudnia – 4 stycznia"), the marker reused from `PROGRAM_NOTE`. Days: "w 1 dniu", "w 2 dniach" … The quiet text is one neutral sentence with no regret or pressure words (for example "W zeszłym tygodniu nie było grania. Podkład czeka, kiedy zechcesz."). A test renders the copy over a grid of reports and fails on the snapshot test's judging words plus pressure words ("szkoda", "musisz", "powinieneś", "powinnaś", "zaległ", "seria", "ranking") and colour words, and checks the program marker is always present.

## Phase 1: Week records and the report facts
### Overview
Read a week of sessions and turn two weeks into report facts. Pure logic plus one additive store method; nothing shown yet.

### Required changes
#### 1. Store method
- **File**: `src/played-minutes/playSessionStore.ts` (+ `playSessionStore.test.ts`)
- **Goal**: Return the records of the Monday-to-Sunday week containing a date, reusing the `byDay` range of `sumWeek`.
- **Contract**: `PlaySessionStore.weekSessions(when: Date): Promise<PlaySession[]>`; `sumWeek` may reuse it; `weekTotals`, `save`, `previousSnapshotSession` and `validate` unchanged.
#### 2. Store fakes
- **File**: `src/graj/session.test.ts`, `src/played-minutes/PlayedMinutesCard.test.tsx`
- **Goal**: Keep the existing fakes valid for the extended interface.
- **Contract**: fakes implement `weekSessions` (returns `[]`); no assertion changes.
#### 3. Report types
- **File**: `src/weekly-report/types.ts`
- **Goal**: The JSON-safe report shape (numbers and ids, no text), so wording can change and a model could later rewrite it (ADR 0005).
- **Contract**: `WeeklyReport = WeekReport | QuietReport`; `WeekReport {kind:'week', weekStart, playedMs, daysPlayed, sessionCount, instruments: string[], tempo: {mainBpm, minBpm, maxBpm} | null, notes: {status:'described', pitchClasses: UsedPitchClass[], lowMidi, highMidi} | {status:'uncertain'} | {status:'none'}, change: WeekChange | null, suggestion: WeekSuggestion}`; `QuietReport {kind:'quiet', weekStart}`; `WeekChange {playedMsDelta, daysPlayedDelta, tempoDeltaBpm, newPitchClasses: number[]}`; `WeekSuggestion {id: 'closer-to-phone'|'other-tempo'|'other-style'|'try-graj', bpm?}`. `UsedPitchClass` imported type-only from `src/snapshot/types.ts`.
#### 4. Weeks and builder
- **File**: `src/weekly-report/buildWeeklyReport.ts` (+ `buildWeeklyReport.test.ts`)
- **Goal**: The rules of Critical Implementation Details as pure functions.
- **Contract**: `reportWeeks(now: Date): {week: Date, before: Date}` (a date inside each of the two weeks); `buildWeeklyReport(week: PlaySession[], before: PlaySession[], weekStart: string): WeeklyReport | null`; records whose `snapshot?.v !== 1` count for minutes and days only.

### Success criteria
#### Automated
- 1.1 `pnpm vitest run src/played-minutes/playSessionStore.test.ts src/weekly-report` passes, covering: `weekSessions` returns only the records of the given week (Monday and Sunday included, the days around excluded); `reportWeeks` across a month, a year and a DST change; `buildWeeklyReport` for an empty week after an empty week (`null`), a quiet week after a played one, practice-log sessions only (no tempo, notes `none`, `try-graj`), a chord instrument, an uncertain one-note week, a described week with pitch-class weighting and range, two instruments, a week with and without a week before, new notes, and each suggestion rule and their order
- 1.2 `pnpm test` passes in full
- 1.3 `pnpm typecheck && pnpm lint` pass

## Phase 2: Wording
### Overview
Polish text of the report, rendered from the facts; nothing graded, nothing coloured, nothing that presses.

### Required changes
#### 1. Copy
- **File**: `src/weekly-report/copy.ts` (+ `copy.test.ts`)
- **Goal**: Rows of the card from a report, following Critical Implementation Details.
- **Contract**: `weeklyReportRows(report: WeeklyReport) → { title, dates, programNote, quiet: string | null, rows: {label, value}[], suggestion: {label, text} | null }`; labels Zagrane, Tempo (only with snapshots), Instrumenty (only with instruments), Dźwięki (only when notes are not `none`), Co się zmieniło (only with a change), suggestion label Na następny tydzień; a quiet report has `quiet` set, no rows and no suggestion; a week report has `quiet: null`; `weekDatesLabel(weekStart)` for the subtitle; minutes words from `src/played-minutes/copy.ts`, note names from `src/graj/music/theory.ts`, the marker from `src/snapshot/copy.ts`.
#### 2. Public surface
- **File**: `src/weekly-report/index.ts`
- **Goal**: One import point for the start screen.
- **Contract**: exports the builder, `reportWeeks`, `weeklyReportRows`, the types and (in Phase 3) the card.

### Success criteria
#### Automated
- 2.1 `pnpm vitest run src/weekly-report` passes, covering: the date subtitle within a month and across months and years; day and minute plurals (1, 2, 5, 22); each row present or omitted per the rules; the quiet sentence; a grid of reports whose texts never contain the judging, pressure or colour words and always contain the program marker
- 2.2 `pnpm typecheck && pnpm lint` pass

## Phase 3: Card on the start screen, end-to-end check and docs
### Overview
Show the report under the entries, prove it in the browser with seeded sessions and a fixed clock.

### Required changes
#### 1. Card
- **File**: `src/weekly-report/WeeklyReportCard.tsx` (+ `WeeklyReportCard.test.tsx`)
- **Goal**: Read the two weeks, build the report and show it; render nothing while loading, on a read failure or for `null`.
- **Contract**: `<WeeklyReportCard store? now? />` (defaults: `createIndexedDbPlaySessionStore()`, `() => new Date()`); a `section` with `role="region"` and `aria-label` "Raport tygodnia", the title, dates and program note visible, rows as a labelled list (labels 20 px, values 24 px or larger), white text on the screen's dark blue like the snapshot card, no colour carrying meaning; the store is read once on mount.
#### 2. Start screen
- **File**: `src/start/StartScreen.tsx` (+ `src/start/StartShell.test.tsx`)
- **Goal**: Place the card after the "Dziennik ćwiczeń" link, so the entries and the link stay where they are.
- **Contract**: `StartScreen` renders `<WeeklyReportCard />`; an optional prop passes a store and clock through for tests; the existing start-screen tests stay green and one test shows the card from a seeded fake store.
#### 3. End-to-end and docs
- **File**: `e2e/weekly-report.spec.ts`, `README.md`
- **Goal**: Browser proof and one README line about the weekly report.
- **Contract**: with the clock fixed on a Wednesday, sessions seeded into the `playSessions` store of the `grajek` database (one Graj session with a snapshot and one without, in the previous week; one in the week before) make the start screen show the "Raport tygodnia" region with the program note, Zagrane, Tempo and Co się zmieniło; with only an older week seeded the quiet sentence shows; with no sessions no region shows; the entries and the log link stay visible and work.

### Success criteria
#### Automated
- 3.1 `pnpm vitest run src/weekly-report src/start` passes, covering: the card for a week report, a quiet report, no report, a read failure and while loading; the start screen keeps its entries and link and shows the card below them
- 3.2 `pnpm test && pnpm lint && pnpm typecheck && pnpm build` pass
- 3.3 `pnpm test:e2e` passes in full, including the new weekly-report spec, the Graj and snapshot specs and the practice-log specs
#### Manual
- 3.4 On a real phone, after a week with a few Graj sessions, the start screen on Monday shows the report; it reads as a description, not a grade, and nothing in it depends on colour
- 3.5 After a week without playing the start screen shows only the neutral sentence, and after two quiet weeks no report

## Testing Strategy
Unit (Vitest): the builder and copy with hand-built `PlaySession` records reusing `src/snapshot/fixtures.ts` snapshots; the store with `fake-indexeddb` (pattern of `playSessionStore.test.ts`); the card and the start screen with Testing Library and an injected store and clock. E2E (Playwright): fixed clock plus sessions seeded into IndexedDB through `page.evaluate`, so no microphone run is needed. The Manual rows cover the real-week behaviour on a phone.

## Performance Notes
Two `byDay` range reads of seven days each, once when the start screen mounts, after the entries have rendered; a week holds at most a few dozen small records.

## Migration Notes
None. Nothing new is stored; the store method is a read.

## References
- Roadmap slice S-05: `context/foundation/roadmap.md`; issue #26 owner comments of 2026-12-07 and 2026-12-08
- PRD v2: `context/prd/prd-v2.md` (US-06, FR-006, "a player is compared only with themselves")
- ADR 0005 (rules-only report must work without a model), ADR 0002 (no rankings or streaks): `context/discovery/decisions/`
- Test F2: `context/discovery/tests/F2-snapshot-after-playing.md`
- Built on: `context/archive/2026-12-07-migawka-po-graniu/plan.md` (S-04), `src/snapshot/`, `src/played-minutes/playSessionStore.ts`

## Progress

### Phase 1: Week records and the report facts
#### Automated
- [x] 1.1 `pnpm vitest run src/played-minutes/playSessionStore.test.ts src/weekly-report` passes, covering: `weekSessions` returns only the records of the given week; `reportWeeks` across a month, a year and a DST change; `buildWeeklyReport` for every case and each suggestion rule and their order — 1f63358
- [x] 1.2 `pnpm test` passes in full — 1f63358
- [x] 1.3 `pnpm typecheck && pnpm lint` pass — 1f63358

### Phase 2: Wording
#### Automated
- [x] 2.1 `pnpm vitest run src/weekly-report` passes, covering: the date subtitle, plurals, each row present or omitted, the quiet sentence, and a grid of reports with no judging, pressure or colour words and always the program marker — d2bd7f8
- [x] 2.2 `pnpm typecheck && pnpm lint` pass — d2bd7f8

### Phase 3: Card on the start screen, end-to-end check and docs
#### Automated
- [x] 3.1 `pnpm vitest run src/weekly-report src/start` passes, covering: the card for a week report, a quiet report, no report, a read failure and while loading; the start screen keeps its entries and link and shows the card below them — e35d3db
- [x] 3.2 `pnpm test && pnpm lint && pnpm typecheck && pnpm build` pass — e35d3db
- [x] 3.3 `pnpm test:e2e` passes in full, including the new weekly-report spec, the Graj and snapshot specs and the practice-log specs — e35d3db
#### Manual
- [x] 3.4 On a real phone, after a week with a few Graj sessions, the start screen on Monday shows the report; it reads as a description, not a grade, and nothing in it depends on colour — e35d3db
- [x] 3.5 After a week without playing the start screen shows only the neutral sentence, and after two quiet weeks no report — e35d3db
