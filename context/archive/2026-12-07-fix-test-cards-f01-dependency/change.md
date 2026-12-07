---
change_id: fix-test-cards-f01-dependency
title: Fix F-01 dependency in test cards F1, T1 and T2
status: archived
created: 2026-12-07
updated: 2026-12-07
archived_at: 2026-12-07T07:23:55Z
---

## Notes

https://github.com/piotrczyz/grajek/issues/26

Task for this run (from the issue owner's comment on #26): "Fix the test cards F1, T1 and T2 in context/discovery/tests: they list F-02 (accounts, stage 2) as a required step, but it should be F-01 (played minutes)." Change only the test cards and their README; only the dependency reference changes.

<!-- rs-feature · track: initiative · client: piotr@rocksoft.pl · repository: Grajek -->

## Summary

Grajek changes direction. Today it is a non-commercial practice log for music-school students aged 7-13. The owner wants it to become an app that maximizes the joy of playing an instrument: playing along with a backing track, improvising, playing with others, and getting a short report after each session. This issue covers documentation only: a new PRD (v2), the decision records it needs and the test cards for the first stage. No application code is written or changed.

## Problem & context

- **Who / when / cost:** people who play an instrument (children, teenagers, adult hobbyists) often play alone, with nothing that makes practice feel like music. They play less and many give up.
- **Current system:** PRD v1 (`context/prd/prd.md`) describes a practice log whose goal is regularity, not playing. Its Non-Goals exclude grading and sound recognition, accounts, a parent view and a teacher role, a native app and monetization. ADR 0001 keeps all identifying data on the device; ADR 0002 forbids currency, rankings and streaks. A hidden prototype "Zagraj i sprawdź" (`?spike=nuty`) already listens to the microphone and compares the playing with a reference melody.
- **Why the old direction is not enough:** market research done for the owner found that grading playing against sheet music is already offered for wind and string instruments by an existing app with a Polish version, so recognition alone is not a differentiator. No product was found that combines an adaptive backing track, an app that listens and describes the playing, and playing together.
- **Source material:** the owner's brief, both master plans, the review of the first one and three research reports are in `context/discovery/wizja-2/` on `main`. `master-plan-v0.2.md` is the approved direction and wins over the older files where they differ. PRD v2 and the decision records must be based on these files and link to them; the research files stay unchanged.

## Scope

### In scope

1. `context/prd/prd-v2.md`: the new PRD. It replaces the vision, persona, success criteria, requirements, access control and Non-Goals of v1. PRD v1 stays in the repository as the record of the previous direction.
2. New decision records in `context/discovery/decisions/` (see Decisions), including one that amends ADR 0001.
3. An updated `context/discovery/glossary.md` with the terms in the Glossary below.
4. Test cards for the first stage, one file per test (F1-F4, N1, N2, T1, T2, O1), each with: question, test, pass threshold, owner, time limit, decision after a failure.
5. A list of questions for the lawyer (test O1).
6. `context/foundation/roadmap.md` updated to the stages below.

**The product PRD v2 must describe**

The player app has one start screen with three entries. From opening the app to the first sound with a backing track takes a dozen or so seconds, with no registration and no setup.

1. **Graj (Play).** A backing track generated from chords in a chosen style, with adjustable tempo and key for the player's instrument. The app suggests the notes that fit the current chord, already written for the player's instrument. A "play an answer" game: the app plays a short phrase and the player answers in their own way.
2. **Dograj się (Overdub).** The player records their own track to the backing track or to a track recorded by a friend or a teacher, then listens to the whole.
3. **Razem (Together).** Several people in one room: shared tempo, shared start, the same chords on every phone. The sound travels through the air; no audio is sent over the network.

After each session the player gets a **snapshot**: minutes played, tempo, which notes and scale they used, what changed since last time, one suggestion for next time. Once a week a short **progress report**. AI is used only to write these reports from the session's numbers.

Every instrument can be practised with Grajek: backing tracks, note suggestions, recording, overdubbing, the Together mode and counting played minutes work for all instruments from day one. Only the detail of the snapshot differs: for instruments playing one note at a time it also describes the notes played; for chords (piano, guitar) it starts with minutes and tempo.

**Stages**

- Stage 1: the three entries, snapshots, the first-stage tests. The app works without an account; data stays on the phone.
- Stage 2: accounts created by an adult, the free teacher tool, a shared library of recordings, groups.
- Stage 3: app stores and the first paid offer, chosen after value is proven; a sheet music library with transposition and a second voice.
- Stage 4: a marketplace where musicians and teachers sell courses, backing tracks and tracks to overdub, started with 2-3 commissioned courses; then other countries.

**First-stage tests (cards to write)**

- F1 Playing with a backing track: 10-15 people, 2 weeks. Proposed pass: at least 60% play in week 2 and the median is at least 30 played minutes a week.
- F2 Snapshot: three versions in turn (none, rules only, written by a model). Proposed pass: a snapshot gives more voluntary repeat attempts than none; if rules match the model, the model is dropped.
- F3 Overdub: 4 groups of 2-4 people record tracks to a shared backing track. Proposed pass: 3 of 4 groups finish and ask for another piece.
- F4 Together in one room: 2-3 instruments. Outcome: whether the mode listens at all or only keeps tempo and chords.
- N1 Teacher tool: 5 teachers, 4 weeks, free, the summary may be sent by hand. Proposed pass: 3 of 5 use it every week and can name what they changed in a lesson.
- N2 Parent view: weekly summary for parents of F1 participants. Proposed pass: at least half open it in week 3 and children do not play under pressure.
- T1 Backing track and microphone at the same time, on an iPhone and 2-3 Android phones. Outcome: the installable web app is enough / a native wrapper is needed / a native audio module is needed.
- T2 Recognizing notes in free playing, instrument by instrument, on recordings of professional musicians. Proposed pass per instrument: the musician accepts the session description as true in 9 of 10 sessions.
- O1 Legal consultation and documents, before any test in which a child's data reaches a server.

All thresholds are proposals. Each card must say they are approved by the owner before the test starts, not after the results.

### Out of scope (non-goals)

- Any application code, deployment or cloud change — this issue is documentation only.
- Chat with an AI assistant — AI only writes reports from numbers.
- Playing together live over the internet — the required delay cannot be met on phones; the two modes above replace it.
- Rankings and comparisons between players — a player is compared only with themselves.
- Paid features in stage 1 and 2 — monetization waits until value is proven.
- A curriculum that mirrors music school — the product is for playing beyond school.

## Access & roles

- **Player:** uses the app without an account; data stays on the phone.
- **Parent** (from stage 2): creates an account, adds their children, sees their played minutes and snapshots.
- **Teacher** (from stage 2): creates an account, adds students, sees their progress in a separate browser view. Free at first.
- A child joins with a code from a parent or teacher. A child gives no e-mail and registers nothing alone.
- No age limit. Groups and classes are closed, created by an adult, with no public profiles and no messages between children.

## Success criteria

- **Primary:** PRD v2 lets a builder start stage 1 without asking the owner what the product is, who it is for and what is excluded.
- **Secondary:** every first-stage test has a card that can be run as written.
- **Guardrails:** PRD v1, ADR 0001 and ADR 0002 stay readable as history; every statement that reverses them says so explicitly. No demand claim is presented as proven: none has been tested yet.

**Product measures PRD v2 must define**

- Main: minutes actually played per person per week, counted from the microphone (time when the instrument is heard), not typed in and not time with the app open.
- Control: how many players come back in week 2 and week 4.
- Playing together: tracks overdubbed onto someone else's recording; groups asking for another piece.
- Teacher tool: teachers who look at it every week; whether their students play more.

## Requirements

- FR-001: A player can start playing with a backing track from the start screen without registration or setup. Priority: must-have. Change: new
- FR-002: A player can change the style, tempo and key of the backing track for their instrument. Priority: must-have. Change: new
- FR-003: A player can see which notes fit the current chord, written for their instrument. Priority: must-have. Change: new
- FR-004: A player can record their own track to a backing track or to another person's track and listen to the result. Priority: must-have. Change: new
- FR-005: Several players in one room can start together and follow the same tempo and chords on their own phones. Priority: must-have. Change: new
- FR-006: A player gets a snapshot after each session and a weekly progress report. Priority: must-have. Change: new
- FR-007: A player can check a specific melody against its notes. Priority: nice-to-have. Change: modified (today's hidden prototype becomes an option)
- FR-008: A parent can create an account, add children and see their progress. Priority: must-have (stage 2). Change: new
- FR-009: A teacher can create an account, add students and see their progress. Priority: must-have (stage 2). Change: new
- FR-010: A player can still log practice, set a weekly goal and a practice time, and collect surprise badges. Priority: must-have. Change: preserved

## Acceptance criteria

### AC-01: PRD v2 exists and replaces the v1 direction

- **Given** the repository after this change
- **When** a reader opens `context/prd/prd-v2.md`
- **Then** it states the goal (joy of playing), the main measure (played minutes), the three entries, the snapshot, the access model, the stages and the non-goals above, and names each v1 Non-Goal it reverses

### AC-02: Decisions are recorded

- **Given** the repository after this change
- **When** a reader opens `context/discovery/decisions/`
- **Then** each decision listed under Decisions has its own record, and the record on accounts says how it amends ADR 0001

### AC-03: Test cards are runnable

- **Given** the nine first-stage tests
- **When** a reader opens any card
- **Then** it has a question, a test, a pass threshold marked as a proposal, an owner, a time limit and a decision after a failure

### AC-04: Nothing but documentation changed

- **Given** the pull request for this issue
- **When** its changed files are listed
- **Then** all of them are under `context/`, and PRD v1, ADR 0001, ADR 0002 and the files in `context/discovery/wizja-2/` are unchanged

## Business rule

Grajek counts the minutes a player actually plays and describes what they played, without judging improvisation as right or wrong.

Inputs: the sound of the instrument through the microphone, the chosen backing track (style, tempo, key) and the player's instrument. Output: the snapshot after a session and the weekly progress report. The player meets the rule right after they stop playing.

Supporting rules: in improvisation there are no wrong notes, the report describes and suggests. When recognition is uncertain the app says it could not recognize the playing instead of guessing. A new feature that needs a fourth entry or a settings screen before playing does not enter stage 1.

## Constraints & preserved behavior

- The existing practice log (profile, weekly goal, practice time, logging, month view, badges, progress card) keeps working as it does today.
- ADR 0002 stays in force: no currency, shop, rankings or streaks that reset.
- Before the first test in which a child's data reaches a server, the legal consultation (O1) must be done. Its first question: may a teacher add a student under 16 without the parent's consent. Possible answers to check: the teacher invites and the parent approves; or the school is the data controller under a contract.
- The model that writes reports receives only numbers from the session: no name, no recording, no free text.
- Children's recordings are not published; only group members, the parent and the teacher can hear them.
- Repertoire starts from public-domain melodies and the owner's own arrangements.

## Non-functional requirements

- From opening the app to the first sound with a backing track: a dozen or so seconds.
- The app works without an account; without one, no playing data leaves the phone.
- Snapshots are readable from a music stand, without holding the phone, and do not rely on telling red from green.
- Bluetooth headphones are not supported for listening to the player.
- Every report is clearly marked as written by a program.

## Open questions

- Who is the lawyer for O1 and by when. Until then tests N1, N2 and anything storing children's data on a server cannot start.
- In which order instruments are checked in T2. Everyone can play from day one; the order only decides where the note description is verified first.
- Which model provider writes the reports. One provider's terms exclude apps likely to be used by people under 18.
- Who pays, for what, and how much — deliberately postponed until value is proven.
- Whether chord progressions alone are free of copyright in Poland — needs legal confirmation.
- Who owns each test and its time limit — the cards will carry empty owner fields until the owner names people.

## Glossary

**Graj (Play)**: the entry where a player plays alone with a backing track and note suggestions. _Avoid_: lesson, exercise

**Dograj się (Overdub)**: the entry where a player records a track on top of a backing track or another person's track. _Avoid_: multiplayer, live play

**Razem (Together)**: the entry for several players in one room with shared tempo and chords. _Avoid_: online band, live session

**Migawka (Snapshot)**: the short description a player gets after a session. _Avoid_: grade, score, assessment

**Raport postępu (Progress report)**: the weekly summary built from snapshots.

**Zagrane minuty (Played minutes)**: time during which the instrument is heard by the microphone. _Avoid_: screen time, logged time

**Narzędzie nauczyciela (Teacher tool)**: the separate browser view where a teacher sees students' progress. _Avoid_: platform, marketplace

## Decisions

### ADR-0003: joy-of-playing-and-played-minutes

The product's goal changes from regularity to the joy of playing, measured by minutes actually played. This reverses the v1 Non-Goal on sound recognition.

### ADR-0004: adult-created-accounts-and-data-off-device

Accounts are created by a parent or a teacher; a child joins with a code. Playing data may leave the device for account holders. This amends ADR 0001, which stays valid for use without an account.

### ADR-0005: ai-reports-from-numbers-no-chat

AI only writes snapshots and progress reports from session numbers. No chat, no name, no recording sent to the model. A rules-only report must work without the model.

### ADR-0006: playing-together-not-live-over-internet

Playing together means one room (Together) or recording in turn (Overdub). Live play over the internet is excluded because the delay it needs cannot be met on phones.

### ADR-0007: sheet-music-format

Pieces are stored in MusicXML at sounding pitch with the instrument's transposition recorded, so one version serves every instrument.

## Metadata

- **Client:** piotr@rocksoft.pl
- **Repository:** Grajek (git@github.com:piotrczyz/grajek.git)
- **Track:** initiative
- **Product type:** web app (installable, mobile-first)
- **Target scale:** small
- **Created with:** rocksoft-koda rs-feature 0.8.1

---
<!-- rs-feature:meta -->
- client: piotr@rocksoft.pl
- requested-by: piotr@rocksoft.pl
- track: initiative
- plugin: rocksoft-koda/rs-feature 0.8.1
- created: 2026-12-06T21:57:00.797Z


### Issue comments

**koda-guide** (2026-12-06):
<!-- cezar:pr-link
pr_number: 28
pr_url: https://github.com/piotrczyz/grajek/pull/28
pr_state: approved
branch: autofix/koda-issue-26-4e7ead5c
opened_at: 2026-12-06T22:17:35.233Z
last_event_at: 2026-12-06T22:53:26.502Z
-->
🤖 Koda opened **[PR #28](https://github.com/piotrczyz/grajek/pull/28)** for this issue. Status: `approved`.

**koda-guide** (2026-12-06):
2

**koda-guide** (2026-12-07):
Zmieniam odpowiedź z „2” na: buduj dalej bez czekania na mój przegląd każdego kroku.

Zbuduj wszystkie kroki etapu 1, które nie są zablokowane, każdy jako osobny PR, stackowany na tym, od którego zależy (pierwszy na PR #28), w tej kolejności:
S-01, S-02, S-08, S-04, S-06, S-07, S-05, S-03, S-09.

- S-01: użyj na razie jednej melodii z domeny publicznej w 2–3 stylach jako utworu startowego; repertuar podmienię później.
- S-08: pierwsza wersja tylko prowadzi (tempo, wspólny start, akordy), bez słuchania.
- Nie buduj S-10 (czeka na wybór dostawcy modelu i konsultację prawną).
- Przy okazji popraw karty testów F1, T1 i T2 w context/discovery/tests: jako wymagany krok podają F-02 (konta, etap 2), a powinno być F-01 (zagrane minuty).

PR-y sprawdzę i zatwierdzę po kolei; poprawki do F-01 zgłoszę w PR #28.
