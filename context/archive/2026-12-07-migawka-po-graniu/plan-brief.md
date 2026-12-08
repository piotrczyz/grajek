# Migawka po graniu — Plan Brief
Full plan: `context/changes/migawka-po-graniu/plan.md` · slice text and owner directions: `change.md` · roadmap slice S-04 (`context/foundation/roadmap.md`) · PRD v2 US-05, FR-006 · ADR 0005 · test cards F2, T2

Skipped: rs-research (Jev unavailable, dry mode; the listener, session, store, spike segmenter and Graj screen were read directly and were enough), rs-frame (Jev unavailable; the slice states an outcome, no cause or fix to test).

## What & why
After each Graj session the player gets a snapshot computed by rules on the phone: minutes, tempo, notes and scale (one-note instruments), what changed since last time, one suggestion, honest when recognition is unsure. It is version 2 of test F2 (does a snapshot make people play again) and the base of the weekly report (S-05).

## Starting point
A Graj session ends through one path (`src/graj/session.ts:163-187`) and saves only minutes, `withBacking` and `instrument`. The F-01 listener does not expose its frames. The spike has a pure note segmenter that can be reused.

## Desired end state
A large-type, text-only snapshot card under the saved-minutes line, marked as written by a program, stored as structured numbers inside the session record. Practice log, played-minutes card and `?spike=nuty` unchanged.

## Complexity
MEDIUM. One increment, four phases: mostly pure, well-tested logic in a new folder plus one optional listener hook, one optional record field and one card. No migration, schema version or dependency change; the unknown is acoustic (backing bleed, thresholds) and is handed to T2.

## Key decisions made
| Decision | Choice | Why | Source |
|---|---|---|---|
| Increments | one increment, four phases | owner: as few as sensible; fits the budget (rs-core §8) | Issue |
| Research / framing | skipped | Jev unavailable (dry mode); outcome stated, code read directly | Auto |
| Where the snapshot is stored | optional `snapshot` field on `PlaySession`, no migration | advisor (HIGH): `validate` checks named fields only (`playSessionStore.ts:54-61`), one `put` so no half-saved state, `byDay` range already serves S-05, a migration v7 has no rollback | Consult |
| Stored form | structured numbers and ids, `v: 1`, no rendered text; Polish text built at display time | ADR 0005: a model later gets numbers only; S-05 builds from facts; wording can change without data change | Auto |
| Where note frames come from | optional `onFrame(frame, heard)` on `startListening`; `NoteCollector` feeds the spike `segment` only with heard frames, flushes one phrase at a time | advisor (MEDIUM): single poll point (`listener.ts:155-166`), F-01 contract unchanged, constant memory like F-01 | Consult |
| When notes are "not recognised" | needs >= 12 notes in >= 3 phrases, note time >= 35% of played time, octave-suspect <= 25%, unstable events <= half; events with pitch spread > 60 cents dropped; all constants in one file | advisor tightened my proposal (12 events, 3 phrases, stability); guesses until T2 | Consult |
| Scale | named only with >= 5 used pitch classes, one major scale >= 85% and >= 5 points ahead of the runner-up; shown "C-dur (a-moll)" | advisor margin; relative keys share notes, so one name would guess | Consult |
| Scope of the snapshot | Graj sessions only | tempo is known only with the backing; card sessions carry no instrument (`PlaySession` fields) | Auto |
| Meaning of tempo | backing tempo; main = most time, range = BPMs held >= 5 s | tempo changes live (`session.ts:236-247`); a single last value would hide it | Auto |
| Note names | sounding pitch, Polish root names of the key names, octave number for the range | ADR 0007 stores sounding pitch; written pitch per instrument is S-02 | Auto |
| Instruments with notes | Skrzypce, Flet, Wiolonczela, Trąbka + a short alias list in one data table; Pianino, Gitara, Ukulele, Perkusja, Inny and unknown: minutes and tempo | PRD US-05 (one note at a time); T2 order is open, so one table to reorder (`Block: no`) | Auto |
| "Since last time" | last session of the same instrument that has a `v 1` snapshot; minutes, tempo, new notes, range only above small thresholds | notes of another instrument are not comparable; small noise would read as a verdict | Auto |
| Suggestion | exactly one, fixed priority: closer-to-phone, play-longer, add-scale-note, other-tempo, other-style; invitations only | PRD US-05 (describe and suggest, never grade) | Issue |
| Wording and colour | counts, names and ranges only; uncertainty is the program's limit, never the player's fault; no colour carries meaning; a copy test bans judging and colour words | PRD US-05 and NFR (music stand, no red/green); advisor: judgement risk | Issue |
| Program marker | "Napisane przez program na Twoim telefonie" always on the card | ADR 0005: every report marked as written by a program | Issue |
| Readable from a stand | 30 px or larger values, 20 px or larger labels, dark background with white text; screen wake lock while shown, best-effort | PRD NFR: readable without holding the phone; the listener's lock is released at Stop (`listener.ts:190`) | Auto |
| Failure behaviour | snapshot is built before the single save; any failure degrades (no comparison, or no snapshot) and never loses the minutes | F-01 minutes are the main measure (ADR 0003) | Auto |
| F2 version 2 | this snapshot is the rules-only version; S-10 can later rewrite the same stored numbers | issue direction; ADR 0005 | Issue |
| E2E | two Playwright tests with the existing fake microphone: Gitara (minutes and tempo only) and Flet (one steady note, not recognised) | the fake input cannot make a real melody; described notes are covered by unit tests | Auto |

## Scope
In: `src/snapshot/` (types, constants, collector, scale, uncertainty, instruments table, tempo, change, suggestion, builder, copy, card, wake lock), `onFrame` on the listener, `snapshot` field and `previousSnapshotSession` on the store, session wiring, Graj ended view, `pitchClassName`/`midiNoteName` in `theory.ts`, two e2e tests, one README line. Out: S-05, S-10, a snapshot history screen, written pitch per instrument, heard-gate retuning, spike changes, any server or account.

## Architecture / Approach
Listener frames (`onFrame`) → `NoteCollector` (heard-gated, spike `segment`, aggregates) → `describeNotes` + `bestScale` → `buildSnapshot` (with tempo trail, previous snapshot, suggestion) → stored in the session record at the one end path → `snapshotRows` → `SnapshotCard` in `GrajScreen`.

## Increments at a glance
| # | Delivers | Depends on | User-visible | Key risk |
|---|---|---|---|---|
| 1 | Snapshot card after a Graj session, stored with the session | — (stacked on S-01's branch by the orchestrator) | yes | speaker backing described as the player's notes; thresholds untested |

## Phases at a glance
| Phase | Increment | Delivers | Key risk |
|---|---|---|---|
| 1 | 1 | collector, uncertainty, scale, instrument table, note names | thresholds are guesses |
| 2 | 1 | tempo trail, change, suggestion, builder, Polish copy | wording that reads as a verdict |
| 3 | 1 | listener hook, store field and lookup, session wiring | never losing the saved minutes |
| 4 | 1 | card, Graj screen, e2e, README | readability on a stand; wake lock support |

## Open risks & assumptions
- decision-to-verify: the heard gate cannot separate a loud backing pitch from the player when both sound together; the note description can then name the backing's notes. The uncertainty rules cap but do not remove this. Advisor confidence MEDIUM. T2 is the ship gate for the notes section: if it shows bleed at any setting, drop notes from Graj and keep minutes and tempo (the card already has that form).
- decision-to-verify: all thresholds are untested guesses in `src/snapshot/recognition.ts`; "not recognised" may show for a player who played fine (staccato is under-counted by the 35% rule). Wording keeps that the program's limit.
- Manual criteria 4.4 to 4.6 need a real phone and stay pending in an autonomous run.
- Screen wake lock is best-effort; unsupported browsers just dim as usual.
- The roadmap unknown (instrument order of T2) does not block: the table lists the four one-note presets and is easy to reorder.

## Success criteria (summary)
Unit tests for every pure module, the store, the listener hook, the session and the card; `pnpm test`, lint, typecheck, build and the full Playwright suite stay green (practice-log specs and the `?spike=nuty` spec included); two new e2e tests show the snapshot card with the program note after a Graj session.
