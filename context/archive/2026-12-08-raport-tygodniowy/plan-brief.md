# Raport tygodniowy — Plan Brief
Full plan: `context/changes/raport-tygodniowy/plan.md` · slice text: `change.md` · roadmap slice S-05 (`context/foundation/roadmap.md`)

## What & why
PRD v2 US-06 / FR-006: once a week a player gets a short progress report built from their snapshots, marked as written by a program, rules only (ADR 0005), compared only with themselves. This is the rules version of test F2's weekly report; the model-written version (S-10) is not built (owner, issue #26).

## Starting point
S-04 stores a numbers-only snapshot inside each Graj `PlaySession` (`src/snapshot/types.ts:68-74`, `src/played-minutes/playSessionStore.ts:26`); the store reads a week by the `byDay` index but returns only a sum (`playSessionStore.ts:74-83`). The start screen shows three entries and the log link and holds no data (`src/start/StartScreen.tsx:9-36`).

## Desired end state
After a week with playing, the start screen shows a "Raport tygodnia" card for that finished week (minutes and days, tempo, instruments, notes, change against the player's own week before, one suggestion) under the entries and the log link. A quiet week after a played one gets one neutral sentence; otherwise no card. Nothing is stored and nothing leaves the phone.

## Complexity
LOW — one new domain folder following the S-04 pattern, one additive read method, one card on an existing screen; no schema, no migration, no dependency, no network. Three phases because the wording rules (no grading, no pressure) deserve their own tested step.

Skipped: rs-research (the S-04 archived plan and a quick read of the store, snapshot and start-screen code settle how it works; Jev was unsure, p=0.59), rs-frame (skipped (Jev p=0.16): the slice states an outcome, not a cause).

## Key decisions made
| Decision | Choice | Why | Source |
|---|---|---|---|
| Area | A1 S-05: one increment inside the one area | Areas block from the orchestrator | Orchestrator |
| Research | Skipped | S-04 plan and the store/snapshot/start code answer how it works; Jev unsure (p=0.59) | Auto |
| Framing | Skipped | Slice states an observable outcome, no stated cause | Jev (p=0.16) |
| Increments | One increment, three phases | Owner: "as few increments as sensible (one is fine)"; all files in one new folder plus small touches | Issue |
| Which week | The last finished Monday-to-Sunday week; same report all week, new one on Monday | US-06 "when the week ends"; weeks run Monday-Sunday in the app (`src/practice/week.ts:17-23`) | Auto |
| Delivery | Shown in the app on the start screen; no push notification | Nothing leaves the phone (owner, ADR 0005); push needs the server | Issue |
| Placement | Start screen, after the "Dziennik ćwiczeń" link | PRD v2 home is the start screen; no fourth entry (PRD v2 rule); the practice log is preserved unchanged (FR-010); entries and log link keep their place | Auto |
| Storage | Computed on read from two weeks of records; no report store | Input already on the phone; a store would add a migration and stale state | Auto |
| Store change | Additive `PlaySessionStore.weekSessions(when)` | Same `byDay` range as `sumWeek` (`playSessionStore.ts:74-83`); fakes updated as in S-04 | Auto |
| Report shape | JSON-safe facts, wording at display time | Mirrors `src/snapshot/types.ts:1-4`; lets S-10 rewrite numbers later (ADR 0005) | Auto |
| Minutes source | All sessions (Graj and practice-log microphone); tempo and notes from snapshots only | Played minutes are the main measure (PRD v2); only Graj sessions carry snapshots | Auto |
| Notes across the week | Pitch classes weighted by share × played time over described snapshots, at sounding pitch, all instruments together | Same naming as the snapshot (S-04 plan, no transposition before S-02) | Auto |
| Comparison | Only with the player's own week before; no row when that week is empty | US-06 "compared only with themselves"; ADR 0002 | Issue |
| Empty week | One neutral sentence only when the week before had playing; nothing for new players or two quiet weeks | Slice risk: report must not read as pressure | Auto |
| Suggestion | One rule-picked invitation: closer-to-phone, other-tempo, other-style, try-graj | Same style as S-04 suggestions (`src/snapshot/suggestion.ts:20-36`) | Auto |
| Copy guard | Test over a grid of reports: no judging, pressure or colour words; marker always present | PRD v2 US-06 marker; S-04 copy test pattern (`src/snapshot/copy.test.ts:6`) | Auto |
| E2E | Fixed clock and sessions seeded into IndexedDB | Pattern of `e2e/weekly-goal.spec.ts:9`; no microphone run needed | Auto |

## Scope
In: `src/weekly-report/**` (types, builder, copy, card, index, tests), `weekSessions` on the play-session store and its two test fakes, the start screen, one e2e spec, one README line.
Out: language model (S-10), network or push, report history, dismiss state, comparison with others, any change to the snapshot, Graj or practice log.

## Architecture / Approach
`src/weekly-report/` mirrors `src/snapshot/`: pure facts from records, Polish copy from facts, a text-only card. The card loads after the start screen renders and shows nothing on failure.

## Increments at a glance
| # | Delivers | Depends on | User-visible | Key risk |
|---|---|---|---|---|
| 1 | Weekly report card on the start screen | — | yes | Wording reads as pressure after a weak week |

## Phases at a glance
| Phase | Increment | Delivers | Key risk |
|---|---|---|---|
| 1 | 1 | `weekSessions`, report types and builder | Week boundaries across DST and year end |
| 2 | 1 | Polish wording and the word guard test | Judging or pressure words slipping in |
| 3 | 1 | Card on the start screen, e2e, README | Start screen slowed or the log link pushed away |

Prerequisites: S-04 (on this branch's base `feat/migawka-po-graniu/1`).

## Open risks & assumptions
- "Less playing than the week before" is shown as a fact (as the S-04 snapshot does); the Manual criterion 3.4 checks it does not read as a grade.
- No notification: the player sees the report only when opening the start screen.

## Success criteria (summary)
Unit tests for the store method, builder, copy and card; full suite, lint, typecheck, build; e2e with seeded sessions showing the week report, the quiet sentence and no card; manual check on a phone after a real week.
