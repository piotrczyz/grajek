---
project: Grajek
version: 2
status: draft
created: 2026-12-06
context_type: brownfield
product_type: web-app
target_scale:
  users: small
---

# Grajek — PRD v2 (the joy of playing)

Sources: the owner's brief and decisions in [wizja-2/README.md](../discovery/wizja-2/README.md); the approved direction [wizja-2/master-plan-v0.2.md](../discovery/wizja-2/master-plan-v0.2.md) (it wins over the older files where they differ); the earlier plan [master-plan.md](../discovery/wizja-2/master-plan.md) and its [review](../discovery/wizja-2/przeglad-master-planu-v0.1.md); the research reports [market and monetization](../discovery/wizja-2/research-rynek-monetyzacja.md), [native app or installable web app](../discovery/wizja-2/research-natywna-vs-pwa.md) and [sheet music, playing together, assistant](../discovery/wizja-2/research-nuty-multiplayer-asystent.md). Decisions: [ADR 0003](../discovery/decisions/0003-joy-of-playing-and-played-minutes.md), [0004](../discovery/decisions/0004-adult-created-accounts-and-data-off-device.md), [0005](../discovery/decisions/0005-ai-reports-from-numbers-no-chat.md), [0006](../discovery/decisions/0006-playing-together-not-live-over-internet.md), [0007](../discovery/decisions/0007-sheet-music-format.md). Vocabulary: [glossary.md](../discovery/glossary.md). First-stage tests: [test cards](../discovery/tests/README.md).

**PRD v2 replaces the vision, persona, success criteria, requirements, access control and Non-Goals of [PRD v1](prd.md).** PRD v1 stays unchanged as the record of the previous direction (a non-commercial practice log for music-school students aged 7-13). Every v1 statement that this document reverses is named in `## Non-Goals` and in `## Scope of Change`. No demand claim in this document is proven: none has been tested yet (see the test cards).

## Current System Overview

Grajek today is an installable, mobile-first web app and a non-commercial practice log for music-school students aged 7-13: profile, weekly goal, practice time with a gentle reminder, logging a practice in about 10 seconds, month view, surprise badges, a shareable progress card, several instruments per profile. All identifying data stays on the device; a small server knows only an anonymous device identifier, the practice time and whether a practice was logged that day (ADR 0001). Gamification has no currency, rankings or streaks that reset (ADR 0002). A hidden prototype "Zagraj i sprawdź" (`?spike=nuty`) already listens to the microphone and compares the playing with a reference melody. The stack is declared in `context/foundation/tech-stack.md`. This PRD describes a change of direction; it contains no application code and none is changed by writing it.

## Problem Statement & Motivation

People who play an instrument (children, teenagers, adult hobbyists) often play alone, with nothing that makes practice feel like music. They play less and many give up. PRD v1 answers a different problem: its goal is regularity of practice, not playing, and it excludes grading, sound recognition, accounts, a parent view, a teacher role, a native app and monetization.

Market research done for the owner found that grading playing against sheet music is already offered for wind and string instruments by an existing app with a Polish version, so recognition alone is not a differentiator. No product was found that combines an adaptive backing track, an app that listens and describes the playing, and playing together. The goal of Grajek changes to **maximizing the joy of playing an instrument**, measured by the minutes a player actually plays. Why now: the owner has decided the new direction and the first-stage tests can start as soon as the owner approves their thresholds. The market claim above is a hypothesis, not a proven demand.

## User & Persona

**Player** (*gracz*): anyone who plays an instrument, from a child to an adult hobbyist, usually alone at home. They open Grajek when they pick up the instrument and want it to sound like music at once: no registration, no setup, a backing track within a dozen or so seconds. The player uses the app without an account; data stays on the phone.

Existing users of the practice log (students 7-13, the *Uczeń* of PRD v1) keep their experience: the log keeps working as it does today (FR-010) and they are players too.

From stage 2 two adults join: the **parent**, who creates an account, adds their children and sees their played minutes and snapshots; and the **teacher**, who creates an account, adds students and sees their progress in a separate browser view. A child joins with a code from a parent or a teacher.

## Success Criteria

### Primary

PRD v2 lets a builder start stage 1 without asking the owner what the product is, who it is for and what is excluded. The product measures PRD v2 defines:

- **Main:** minutes actually played per person per week, counted from the microphone (time when the instrument is heard), not typed in and not time with the app open.
- **Control:** how many players come back in week 2 and week 4. Minutes alone can be inflated by a few enthusiasts.
- **Playing together:** tracks overdubbed onto someone else's recording; groups asking for another piece.
- **Teacher tool:** teachers who look at it every week; whether their students play more.

### Secondary

- Every first-stage test has a card that can be run as written (F1-F4, N1, N2, T1, T2, O1; see the [test cards](../discovery/tests/README.md)).
- Decision point A (after stage 1): go on if F1 passes and F3 or F4 passes; if people do not play more, the core changes before anything else is built.
- Decision point B (after stage 2): value is proven when players come back and play more minutes, and students with a teacher play more than without; only then is it chosen what to charge for and whom.

### Guardrails

- PRD v1, ADR 0001 and ADR 0002 stay readable as history; every statement that reverses them says so explicitly.
- The existing practice log (profile, weekly goal, practice time, logging, month view, badges, progress card) keeps working as it does today.
- ADR 0002 stays in force: no currency, shop, rankings or streaks that reset.
- From opening the app to the first sound with a backing track takes a dozen or so seconds, with no registration and no setup.
- Without an account no playing data leaves the phone.
- The report writer receives only numbers from the session: no name, no recording, no free text.
- No demand claim is presented as proven.

## User Stories

The stories below map the product description of the issue (the three entries, the snapshot, the stages) onto Given/When/Then form; wording is by the planner.

### US-01: Start playing with a backing track
- **Given** a player opens Grajek for the first time on their phone
- **When** they choose Graj and their instrument
- **Then** a backing track in a default style plays within a dozen or so seconds, with no registration and no setup

#### Acceptance Criteria
- From opening the app to the first sound with a backing track takes a dozen or so seconds.
- The player can change the style, tempo and key of the backing track for their instrument while it plays.
- No account is needed and no playing data leaves the phone.

### US-02: Know which notes fit
- **Given** a backing track is playing
- **When** the chord changes
- **Then** the player sees which notes fit the current chord, written for their instrument

#### Acceptance Criteria
- The notes are shown for the player's instrument (including its transposition).
- The "play an answer" game plays a short phrase and the player answers in their own way; the app does not mark the answer right or wrong.

### US-03: Overdub a track
- **Given** a player has a backing track, or a track recorded by a friend or a teacher
- **When** they record their own track to it
- **Then** they can listen to the whole

#### Acceptance Criteria
- Overdubbing works for every instrument.
- Children's recordings are not published; only group members, the parent and the teacher can hear them.

### US-04: Play together in one room
- **Given** several players are in one room, each with their own phone
- **When** one starts the shared session
- **Then** everyone gets the shared tempo, the shared start and the same chords on their own phone

#### Acceptance Criteria
- The sound travels through the air; no audio is sent over the network.
- Live play over the internet is not offered (ADR 0006).

### US-05: Get a snapshot after a session
- **Given** a player has just stopped playing
- **When** the session ends
- **Then** they get a snapshot: minutes played, tempo, which notes and scale they used, what changed since last time, one suggestion for next time

#### Acceptance Criteria
- For instruments playing one note at a time the snapshot also describes the notes played; for chords (piano, guitar) it starts with minutes and tempo.
- When recognition is uncertain the snapshot says it could not recognize the playing instead of guessing.
- The snapshot describes and suggests; it never grades improvisation as right or wrong, and does not rely on telling red from green.
- It is readable from a music stand, without holding the phone.

### US-06: Get a weekly progress report
- **Given** a player has several snapshots in a week
- **When** the week ends
- **Then** they get a short progress report built from those snapshots

#### Acceptance Criteria
- The report is clearly marked as written by a program.
- A report without any language model works (ADR 0005); a player is compared only with themselves.

### US-07: See a child's or a student's progress (from stage 2)
- **Given** a parent has created an account and added a child, or a teacher has added a student, and the child joined with a code
- **When** the adult opens their view
- **Then** they see the child's or student's played minutes and snapshots, with no ranking of players

#### Acceptance Criteria
- A child gives no e-mail and registers nothing alone.
- Groups and classes are closed, created by an adult, with no public profiles and no messages between children.

### US-08: The practice log keeps working
- **Given** a player has used the practice log of PRD v1
- **When** they open Grajek after the change
- **Then** they can still log practice, set a weekly goal and a practice time and collect surprise badges, exactly as before

#### Acceptance Criteria
- Profile, weekly goal, practice time, logging, month view, badges and progress card behave as described in PRD v1.

## Scope of Change

### Product

The player app has one start screen with three entries. From opening the app to the first sound with a backing track takes a dozen or so seconds, with no registration and no setup.

1. **Graj (Play).** A backing track generated from chords in a chosen style, with adjustable tempo and key for the player's instrument; the app suggests the notes that fit the current chord, already written for the player's instrument; a "play an answer" game.
2. **Dograj się (Overdub).** The player records their own track to the backing track or to a track recorded by a friend or a teacher, then listens to the whole.
3. **Razem (Together).** Several people in one room: shared tempo, shared start, the same chords on every phone. The sound travels through the air; no audio is sent over the network.

After each session the player gets a **snapshot** (*migawka*); once a week a short **progress report** (*raport postępu*). AI is used only to write these reports from the session's numbers (ADR 0005).

Every instrument can be practised with Grajek: backing tracks, note suggestions, recording, overdubbing, the Together mode and counting played minutes work for all instruments from day one. Only the detail of the snapshot differs (US-05). Repertoire starts from public-domain melodies and the owner's own arrangements.

### Requirements

FR-001 to FR-010 are the issue's requirements, kept with their ids. FR-011 to FR-015 are added by this PRD from the issue's product description and stages, because the roadmap needs a requirement for every slice; their priorities are the planner's reading of the stage in which the issue places them.

- [new] FR-001: A player can start playing with a backing track from the start screen without registration or setup. Priority: must-have
- [new] FR-002: A player can change the style, tempo and key of the backing track for their instrument. Priority: must-have
- [new] FR-003: A player can see which notes fit the current chord, written for their instrument. Priority: must-have
- [new] FR-004: A player can record their own track to a backing track or to another person's track and listen to the result. Priority: must-have
- [new] FR-005: Several players in one room can start together and follow the same tempo and chords on their own phones. Priority: must-have
- [new] FR-006: A player gets a snapshot after each session and a weekly progress report. Priority: must-have
- [modified] FR-007: A player can check a specific melody against its notes. Priority: nice-to-have. (Today's hidden prototype becomes an option.)
- [new] FR-008: A parent can create an account, add children and see their progress. Priority: must-have (stage 2)
- [new] FR-009: A teacher can create an account, add students and see their progress. Priority: must-have (stage 2)
- [preserved] FR-010: A player can still log practice, set a weekly goal and a practice time, and collect surprise badges. Priority: must-have
- [new] FR-011: A player can play the "play an answer" game: the app plays a short phrase and the player answers in their own way. Priority: must-have (part of the Graj entry)
- [new] FR-012: A player can install Grajek from an app store, and a first paid offer exists, chosen after value is proven. Priority: nice-to-have (stage 3)
- [new] FR-013: A player can open a piece of sheet music transposed for their instrument, with a second voice. Priority: nice-to-have (stage 3)
- [new] FR-014: Musicians and teachers can sell courses, backing tracks and tracks to overdub in a marketplace, started with 2-3 commissioned courses. Priority: nice-to-have (stage 4)
- [new] FR-015: Players in other countries can use Grajek. Priority: nice-to-have (stage 4)

### Stages

- **Stage 1:** the three entries, snapshots, the first-stage tests. The app works without an account; data stays on the phone. Tests F1-F4, T1, T2 run; O1 runs in parallel; N1 and N2 run by hand after O1. Decision point A.
- **Stage 2:** accounts created by an adult, the free teacher tool, a shared library of recordings, groups, more pieces and styles. Decision point B.
- **Stage 3:** app stores and the first paid offer, chosen after value is proven; a sheet music library with transposition and a second voice.
- **Stage 4:** a marketplace where musicians and teachers sell courses, backing tracks and tracks to overdub, started with 2-3 commissioned courses; then other countries.

### What this PRD reverses from PRD v1

- [removed] Goal "regularity of practice" as the product goal: replaced by the joy of playing, measured by played minutes (ADR 0003).
- [removed] Non-Goal "grading and sound recognition": the microphone is used to count played minutes and to describe what was played; Grajek still does not judge improvisation (ADR 0003).
- [modified] Guardrail "no identifying data leaves the device": stays true without an account; for account holders playing data may leave the device (ADR 0004, amending ADR 0001).
- [preserved] ADR 0002 and the gentle practice log (see FR-010 and `## Guardrails`).

The full list is in `## Non-Goals`.

## Constraints & Compatibility

Decisions in force: ADR 0001 (anonymous, minimal notification data; stays valid for use without an account, amended by ADR 0004), ADR 0002 (no currency, shop, rankings or streaks that reset; unchanged), ADR 0003 to ADR 0007 (new).

**Preserved behavior.** The practice log (profile, weekly goal, practice time, logging, month view, badges, progress card) keeps working as it does today (FR-010, US-08).

**Legal and privacy constraints.**
- Before the first test in which a child's data reaches a server, the legal consultation (O1) must be done. Its first question: may a teacher add a student under 16 without the parent's consent. Possible answers to check: the teacher invites and the parent approves; or the school is the data controller under a contract. The questions are in the [lawyer list](../discovery/tests/O1-questions-for-the-lawyer.md).
- The model that writes reports receives only numbers from the session: no name, no recording, no free text (ADR 0005).
- Children's recordings are not published; only group members, the parent and the teacher can hear them.
- Groups and classes are closed, created by an adult, with no public profiles and no messages between children. No age limit.
- Repertoire starts from public-domain melodies and the owner's own arrangements.

**Quality requirements (measurable by an outside observer).**
- From opening the app to the first sound with a backing track: a dozen or so seconds.
- The app works without an account; without one, no playing data leaves the phone.
- Snapshots are readable from a music stand, without holding the phone, and do not rely on telling red from green.
- Bluetooth headphones are not supported for listening to the player.
- Every report is clearly marked as written by a program.

## Business Logic Changes

**Current rule (PRD v1):** Grajek counts Dni z muzyką against the Cel tygodniowy chosen by the student and rewards effort without announcement; a break never takes away what was earned. This rule stays for the practice log (FR-010).

**New rule:** Grajek counts the minutes a player actually plays and describes what they played, without judging improvisation as right or wrong.

Inputs: the sound of the instrument through the microphone, the chosen backing track (style, tempo, key) and the player's instrument. Output: the snapshot after a session and the weekly progress report. The player meets the rule right after they stop playing.

Supporting rules: in improvisation there are no wrong notes, the report describes and suggests. When recognition is uncertain the app says it could not recognize the playing instead of guessing. A new feature that needs a fourth entry or a settings screen before playing does not enter stage 1. A player is compared only with themselves.

## Access Control Changes

Current model (PRD v1): one role, the student; no login, no accounts, one local profile per device.

New model:
- **Player:** uses the app without an account; data stays on the phone.
- **Parent** (from stage 2): creates an account, adds their children, sees their played minutes and snapshots.
- **Teacher** (from stage 2): creates an account, adds students, sees their progress in a separate browser view. Free at first.
- A child joins with a code from a parent or a teacher. A child gives no e-mail and registers nothing alone.
- No age limit. Groups and classes are closed, created by an adult, with no public profiles and no messages between children.

Parents and teachers see results to support, not to compare: the app shows a child no comparison with other players. Whether a teacher may add a student under 16 without the parent's consent is not decided; see `## Open Questions` (O1).

## Non-Goals

Non-Goals of PRD v2:

- Any application code, deployment or cloud change in the change that writes this PRD: it is documentation only.
- Chat with an AI assistant: AI only writes reports from numbers (ADR 0005).
- Playing together live over the internet: the required delay cannot be met on phones; the two modes (Together, Overdub) replace it (ADR 0006).
- Rankings and comparisons between players: a player is compared only with themselves (ADR 0002).
- Paid features in stage 1 and 2: monetization waits until value is proven.
- A curriculum that mirrors music school: the product is for playing beyond school.
- Currency, a shop of rewards, unlockable rewards, random rewards and streaks that reset: unchanged from PRD v1 (ADR 0002).

**PRD v1 Non-Goals and what v2 does with each:**

| PRD v1 Non-Goal | PRD v2 |
|---|---|
| Ocena gry i rozpoznawanie dźwięku | **Reversed.** The microphone counts played minutes and describes the playing (ADR 0003). Improvisation is still never judged right or wrong. |
| Konta, logowanie i synchronizacja między urządzeniami | **Reversed from stage 2.** Accounts created by an adult; use without an account stays (ADR 0004). |
| Widok rodzica i rola nauczyciela | **Reversed from stage 2** (FR-008, FR-009). |
| Mapa przygody | Still out; not part of this direction. |
| Waluta, sklep, nagrody do odblokowania, losowe nagrody | **Kept** (ADR 0002). How the stage 4 marketplace relates to this is an open question. |
| Rankingi, porównania i funkcje społecznościowe | Rankings and comparisons **kept**. Social functions **reversed in part**: closed groups, Together and Overdub, with no public profiles and no messages between children. |
| Kilka Profili na jednym urządzeniu | Still out; not part of this direction. |
| Natywna aplikacja mobilna | **Reversed conditionally** (FR-012, stage 3): the form of the stage 3 packaging follows test T1. |
| Monetyzacja, reklamy, płatne funkcje | **Reversed from stage 3** for a first paid offer chosen after value is proven (FR-012). Advertising is not part of this direction and stays out. |

## Open Questions

1. **Who is the lawyer for O1 and by when.** Until then tests N1, N2 and anything storing children's data on a server cannot start. — Owner: owner. Block: yes for stage 2 (accounts, teacher tool, shared recordings) and for the model-written report; no for stage 1 built without a server.
2. **In which order instruments are checked in T2.** Everyone can play from day one; the order only decides where the note description is verified first. — Owner: owner. Block: no.
3. **Which model provider writes the reports.** One provider's terms exclude apps likely to be used by people under 18. — Owner: owner. Block: yes for the model-written report only; the rules-only report works without it (ADR 0005).
4. **Who pays, for what, and how much.** Deliberately postponed until value is proven (decision point B). — Owner: owner. Block: yes for the first paid offer.
5. **Whether chord progressions alone are free of copyright in Poland.** Needs legal confirmation (a question on the lawyer list). — Owner: lawyer via the owner. Block: no for building; yes before publishing repertoire.
6. **Who owns each test and its time limit.** The cards carry empty owner fields until the owner names people. — Owner: owner. Block: no.
7. **How the stage 4 marketplace squares with ADR 0002 (no shop of rewards).** The marketplace sells courses, backing tracks and tracks to overdub to adults, not rewards for play; the owner should confirm that reading before stage 4. — Owner: owner. Block: no until stage 4.
8. **How the first-stage measures are collected while data stays on the phone.** F1 needs minutes and week 2 / week 4 returns; participants may have to hand in a summary by hand. — Owner: owner of F1. Block: no.
9. **FR-011 to FR-015 and the user stories were derived from the issue's product description.** The owner may correct their priority or wording. — Owner: owner. Block: no.
