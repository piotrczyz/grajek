---
project: Grajek
version: 2
status: draft
created: 2026-12-06
updated: 2026-12-08
prd_version: 2
main_goal: market-feedback   # Auto: stage 1 exists to learn from real players whether they play more; no demand claim is proven (PRD v2 Success Criteria)
top_blocker: external        # Auto: the lawyer for O1, the model provider and the named test owners are all outside the build (PRD v2 Open Questions 1, 3, 6)
source_issue: 26
---

# Grajek — roadmap (PRD v2)

Source: [prd-v2.md](../prd/prd-v2.md) (version 2), issue #26. The earlier roadmap of PRD v1 (the practice log, every slice done) is archived at [archive/2026-12-06-roadmap.md](archive/2026-12-06-roadmap.md). Anchors (main_goal, north star, top_blocker) were decided without a human interview, taking the recommendation of each. Based on [wizja-2/master-plan-v0.2.md](../discovery/wizja-2/master-plan-v0.2.md); first-stage tests: [test cards](../discovery/tests/README.md).

Slice entries carry the stage of the plan in their heading. Two gates of the plan are written as `Block: yes` unknowns on the first slices of the stages they close, so no later stage is built before the answer is on the issue: **decision point A** (stage 1 to 2: F1 passed and F3 or F4 passed) and **decision point B** (stage 2 to 3: players come back and play more minutes, and students with a teacher play more than without).

## Vision recap

Grajek becomes an app that maximizes the joy of playing an instrument: playing along with a backing track, improvising, playing with others and getting a short report after each session. The player app has one start screen with three entries (Graj, Dograj się, Razem) and the first sound with a backing track comes within a dozen or so seconds, with no registration and no setup. The main measure is played minutes per person per week, counted from the microphone. Nothing about demand is proven yet; the first-stage tests are there to find out.

## North star

**North star** here means the one increment that tests the main hypothesis soonest. For Grajek it is **S-01 — Graj z podkladem**: a player hears a backing track a dozen or so seconds after opening the app (US-01, FR-001, FR-002). With S-02 it is the prototype of test F1: if people do not play more with a backing track and fitting notes, nothing built on top of it matters (decision point A). It sits behind F-01 only because played minutes must be counted from the first session.

## At a glance

| ID | Change ID | Outcome | Prerequisites | PRD refs | Status |
|---|---|---|---|---|---|
| F-01 | zagrane-minuty-z-mikrofonu | The app can tell when the player's instrument is heard through the microphone and counts those played minutes for each session, kept on the phone. | — | FR-006, US-05, ADR 0003 | done |
| F-02 | konto-doroslego-i-kod-dolaczenia | An adult can create an account and generate a code that lets a child join, without the child giving an e-mail or registering alone | — | FR-008, FR-009, US-07, ADR 0004 | blocked |
| S-01 | graj-z-podkladem | A player opens the app on one start screen, chooses Graj and their instrument, and hears a backing track generated from chords within a dozen or... | F-01 | FR-001, FR-002, FR-010, US-01, US-08 | done |
| S-02 | podpowiedz-dzwiekow-do-akordu | While the backing track plays, a player sees which notes fit the current chord, written for their instrument. | S-01 | FR-003, US-02, ADR 0007 | done |
| S-03 | zagraj-odpowiedz | A player can play the "play an answer" game: the app plays a short phrase and the player answers in their own way, with no right or wrong answer. | S-02 | FR-011, US-02 | done |
| S-04 | migawka-po-graniu | Right after a session a player gets a snapshot computed by rules on the phone: minutes played, tempo, notes and scale used (for one-note-at-a-time... | S-01 | FR-006, US-05, ADR 0003, ADR 0005 | done |
| S-05 | raport-tygodniowy | Once a week a player gets a short progress report built from their snapshots, clearly marked as written by a program, without any language model... | S-04 | FR-006, US-06, ADR 0005 | done |
| S-06 | dograj-sie-do-podkladu | A player records their own track to the backing track and listens to the whole, for any instrument, with the recording kept on the phone. | S-01 | FR-004, US-03, ADR 0006 | done |
| S-07 | dograj-sie-do-cudzego-nagrania | A player can load a track recorded by a friend or a teacher, record their own track to it and listen to the whole | S-06 | FR-004, US-03, ADR 0006 | done |
| S-08 | razem-w-jednym-pokoju | Several players in one room can start together and follow the same tempo and chords on their own phones | S-01 | FR-005, US-04, ADR 0006 | done |
| S-09 | sprawdz-melodie | A player who wants to play a specific melody can check their playing against its notes | S-01 | FR-007, ADR 0003 | done |
| S-10 | raport-pisany-przez-model | The weekly report and the snapshot can be written in words by a language model from the session's numbers only (no name, no recording, no free... | S-05 | FR-006, US-06, ADR 0005 | blocked |
| S-11 | podglad-dziecka-dla-rodzica | A parent can add their children to their account and see their played minutes and snapshots, with no ranking of players | F-02, S-04 | FR-008, US-07, ADR 0004 | blocked |
| S-12 | konto-nauczyciela-i-uczniowie | A teacher can create an account and add students by code | F-02 | FR-009, US-07, ADR 0004 | blocked |
| S-13 | narzedzie-nauczyciela | A teacher sees their students' played minutes and snapshots in a separate browser view, free at first, with no class ranking and no new screens in... | S-12, S-04 | FR-009, US-07, ADR 0004 | blocked |
| S-14 | grupy-zamkniete | An adult can create a closed group or class for shared playing, with no public profiles and no messages between children. | F-02 | FR-008, FR-009, FR-005, US-07, ADR 0004 | blocked |
| S-15 | wspolna-biblioteka-nagran | Members of a group can share recordings in a library and overdub onto each other's tracks | S-14, S-07 | FR-004, US-03, ADR 0004, ADR 0006 | blocked |
| S-16 | wiecej-utworow-i-stylow | A player can choose from more pieces and styles for the backing track | S-01 | FR-002, US-01 | blocked |
| S-17 | opakowanie-do-sklepow | A player can install Grajek from an app store, in the form test T1 showed is needed (the installable web app, a native wrapper or a native audio... | S-01 | FR-012, ADR 0003 | blocked |
| S-18 | pierwsza-oferta-platna | A first paid offer exists for the group chosen after value is proven (teacher, family or group), and the free player app is unchanged. | S-17 | FR-012 | blocked |
| S-19 | biblioteka-nut-z-transpozycja | A player can open a piece of sheet music from a library, shown transposed for their instrument. | S-01 | FR-013, ADR 0007 | blocked |
| S-20 | drugi-glos-do-utworu | A player can add a second voice to a piece, generated by rules and approved by hand before publication. | S-19 | FR-013, ADR 0007 | proposed |
| S-21 | marketplace-kursow-i-sciezek | Musicians and teachers can sell courses, backing tracks and tracks to overdub in a marketplace, started with 2-3 courses commissioned from... | S-18 | FR-014, FR-004 | blocked |
| S-22 | wyjscie-poza-polske | Players in another country can use Grajek in their own language, with the legal documents of that country. | S-21 | FR-015 | blocked |

## Streams

| Stream | Theme | Chain | Note |
|---|---|---|---|
| A — Solo | Playing alone with a backing track, minutes, snapshots | F-01 → S-01 → S-02 → S-03; S-01 → S-04 → S-05 → S-10; S-01 → S-09, S-16 | Contains the north star (S-01). After S-01 the branches run in parallel. |
| B — Together | Overdub and playing in one room | S-01 → S-06 → S-07; S-01 → S-08; S-14, S-07 → S-15 | Tests F3 and F4. |
| C — Adults and teachers | Accounts, parent and teacher views, groups (stage 2) | F-02 → S-11, S-12 → S-13; F-02 → S-14 | Blocked until O1 is answered and decision point A is reached. |
| D — Sheet music | Library with transposition and second voice (stage 3) | S-01 → S-19 → S-20 | Behind decision point B. |
| E — Stores and marketplace | Stores, first paid offer, marketplace, other countries (stages 3-4) | S-01 → S-17 → S-18 → S-21 → S-22 | Behind T1, decision point B and the owner's decisions on payment. |

## Baseline

- **Frontend:** present — per tech-stack.md: an installable, mobile-first single-page web app (the practice log runs on it today).
- **Backend/API:** partial — per tech-stack.md: a small server for the anonymous notification registry only (ADR 0001); nothing for accounts, recordings or reports.
- **Data:** present — per tech-stack.md: playing and practice data kept on the device; no server store for accounts or recordings.
- **Auth:** absent — the practice log needs none; PRD v2 needs adult-created accounts from stage 2 (F-02).
- **Deployment/infra:** present — per tech-stack.md: static hosting with automatic deployment on every change.
- **Observability:** absent — PRD v1 excluded analytics and trackers; the first-stage measures are collected by hand while data stays on the phone (Open Roadmap Question 9). No foundation is opened for it.

## Foundations

### F-01: Zagrane minuty z mikrofonu (stage 1)
- **Outcome:** The app can tell when the player's instrument is heard through the microphone and counts those played minutes for each session, kept on the phone.
- **Change ID:** zagrane-minuty-z-mikrofonu
- **PRD refs:** FR-006, US-05, ADR 0003
- **Prerequisites:** —
- **Parallel with:** F-02
- **Blockers:** —
- **Unknowns:** Whether the installable web app keeps the microphone and a backing track working together on iPhone and Android (test T1) — Owner: owner of T1 — Block: no (the minutes counter is built either way; T1 decides the packaging in stage 3)
- **Risk:** Background noise and a backing track from the speaker can be counted as playing; the main measure is only as good as this detection.
- **Status:** done
- **Unlocks:** S-01, S-04 and every measure of PRD v2 (the main measure and the return measure are counted from played minutes); the T1 and T2 tests.

### F-02: Konto dorosłego i kod dołączania (stage 2)
- **Outcome:** An adult can create an account and generate a code that lets a child join, without the child giving an e-mail or registering alone; a player without an account is unaffected and no playing data leaves the phone.
- **Change ID:** konto-doroslego-i-kod-dolaczenia
- **PRD refs:** FR-008, FR-009, US-07, ADR 0004
- **Prerequisites:** —
- **Parallel with:** S-01, S-02, S-03, S-04, S-05, S-06, S-07, S-08, S-09
- **Blockers:** —
- **Unknowns:** Legal consultation O1 answered, including whether a teacher may add a student under 16 without the parent's consent — Owner: owner (lawyer to be named) — Block: yes; Decision point A reached (F1 passed and F3 or F4 passed) — Owner: owner — Block: yes
- **Risk:** Auth is absent today; getting the consent model wrong would put children's data on a server without a legal basis.
- **Status:** blocked
- **Unlocks:** S-11, S-12, S-14: parent and teacher views, closed groups (the Auth layer has no counterpart today).

## Slices

### S-01: Graj z podkładem (north star) (stage 1)
- **Outcome:** A player opens the app on one start screen, chooses Graj and their instrument, and hears a backing track generated from chords within a dozen or so seconds, with no registration and no setup; they can change the style, tempo and key for their instrument; played minutes are counted; the existing practice log stays reachable and unchanged.
- **Change ID:** graj-z-podkladem
- **PRD refs:** FR-001, FR-002, FR-010, US-01, US-08
- **Prerequisites:** F-01
- **Parallel with:** F-02
- **Blockers:** —
- **Unknowns:** Which public-domain melodies and own arrangements the owner supplies for the starting piece, in 2-3 styles — Owner: owner — Block: no
- **Risk:** The start screen can slow the practice log or hide it; the first sound takes longer than a dozen or so seconds on low-end phones.
- **Status:** done

### S-02: Podpowiedź dźwięków pasujących do akordu (stage 1)
- **Outcome:** While the backing track plays, a player sees which notes fit the current chord, written for their instrument.
- **Change ID:** podpowiedz-dzwiekow-do-akordu
- **PRD refs:** FR-003, US-02, ADR 0007
- **Prerequisites:** S-01
- **Parallel with:** S-04, S-06, S-08, S-09, F-02
- **Blockers:** —
- **Unknowns:** —
- **Risk:** Written pitch differs per instrument (transposition); a wrong transposition shows wrong notes to the player.
- **Status:** done

### S-03: Zabawa „zagraj odpowiedź” (stage 1)
- **Outcome:** A player can play the "play an answer" game: the app plays a short phrase and the player answers in their own way, with no right or wrong answer.
- **Change ID:** zagraj-odpowiedz
- **PRD refs:** FR-011, US-02
- **Prerequisites:** S-02
- **Parallel with:** S-04, S-05, S-06, S-07, S-08, S-09, F-02
- **Blockers:** —
- **Unknowns:** —
- **Risk:** The game can feel like an exam if the app reacts to the answer as right or wrong.
- **Status:** done

### S-04: Migawka po graniu (stage 1)
- **Outcome:** Right after a session a player gets a snapshot computed by rules on the phone: minutes played, tempo, notes and scale used (for one-note-at-a-time instruments; for chord instruments minutes and tempo only), what changed since last time and one suggestion; when recognition is uncertain it says so.
- **Change ID:** migawka-po-graniu
- **PRD refs:** FR-006, US-05, ADR 0003, ADR 0005
- **Prerequisites:** S-01
- **Parallel with:** S-02, S-03, S-06, S-08, S-09, F-02
- **Blockers:** —
- **Unknowns:** In which order instruments are checked for note description (test T2) — Owner: owner — Block: no (everyone can play from the start)
- **Risk:** A wrong description of the notes reads as a judgement; the snapshot must stay readable from a music stand and independent of colour.
- **Status:** done

### S-05: Raport postępu raz w tygodniu (stage 1)
- **Outcome:** Once a week a player gets a short progress report built from their snapshots, clearly marked as written by a program, without any language model and with no comparison to other players.
- **Change ID:** raport-tygodniowy
- **PRD refs:** FR-006, US-06, ADR 0005
- **Prerequisites:** S-04
- **Parallel with:** S-02, S-03, S-06, S-07, S-08, S-09, F-02
- **Blockers:** —
- **Unknowns:** —
- **Risk:** A weekly report can read as pressure when a week was empty; it needs a neutral wording for that case.
- **Status:** done

### S-06: Dograj się do podkładu (stage 1)
- **Outcome:** A player records their own track to the backing track and listens to the whole, for any instrument, with the recording kept on the phone.
- **Change ID:** dograj-sie-do-podkladu
- **PRD refs:** FR-004, US-03, ADR 0006
- **Prerequisites:** S-01
- **Parallel with:** S-02, S-03, S-04, S-05, S-08, S-09, F-02
- **Blockers:** —
- **Unknowns:** —
- **Risk:** Recording while the backing track plays can pick up the backing track from the speaker and overlap it (test T1).
- **Status:** done

### S-07: Dograj się do nagrania kolegi lub nauczyciela (stage 1)
- **Outcome:** A player can load a track recorded by a friend or a teacher, record their own track to it and listen to the whole; the track is handed over by hand and no recording is sent to a server.
- **Change ID:** dograj-sie-do-cudzego-nagrania
- **PRD refs:** FR-004, US-03, ADR 0006
- **Prerequisites:** S-06
- **Parallel with:** S-02, S-03, S-04, S-05, S-08, S-09, F-02
- **Blockers:** —
- **Unknowns:** —
- **Risk:** Handing a track over by hand may be the point where groups stop (test F3).
- **Status:** done

### S-08: Razem w jednym pokoju (stage 1)
- **Outcome:** Several players in one room can start together and follow the same tempo and chords on their own phones; the sound travels through the air and no audio is sent over the network.
- **Change ID:** razem-w-jednym-pokoju
- **PRD refs:** FR-005, US-04, ADR 0006
- **Prerequisites:** S-01
- **Parallel with:** S-02, S-03, S-04, S-05, S-06, S-07, S-09, F-02
- **Blockers:** —
- **Unknowns:** Whether the mode must listen at all or only keep tempo and chords (test F4) — Owner: owner of F4 — Block: no (the first build only leads: tempo, start, chords)
- **Risk:** Phones may not keep a shared tempo; how phones find each other without an account is open and left to planning.
- **Status:** done

### S-09: Sprawdź konkretną melodię (stage 1)
- **Outcome:** A player who wants to play a specific melody can check their playing against its notes; today's hidden prototype becomes an option on the start screen.
- **Change ID:** sprawdz-melodie
- **PRD refs:** FR-007, ADR 0003
- **Prerequisites:** S-01
- **Parallel with:** S-02, S-03, S-04, S-05, S-06, S-07, S-08, F-02
- **Blockers:** —
- **Unknowns:** —
- **Risk:** The option must not turn the start screen into a fourth entry; it stays inside Graj.
- **Status:** done

### S-10: Raport pisany przez model (stage 1)
- **Outcome:** The weekly report and the snapshot can be written in words by a language model from the session's numbers only (no name, no recording, no free text), marked as written by a program, with the rules-only version as the fallback.
- **Change ID:** raport-pisany-przez-model
- **PRD refs:** FR-006, US-06, ADR 0005
- **Prerequisites:** S-05
- **Parallel with:** F-02
- **Blockers:** —
- **Unknowns:** Which model provider writes the reports (one provider's terms exclude apps likely to be used by people under 18) — Owner: owner — Block: yes; Whether session numbers may leave the phone for a player without an account and for a child (legal consultation O1) — Owner: owner (lawyer) — Block: yes
- **Risk:** If test F2 shows rules match the model, this slice is dropped.
- **Status:** blocked

### S-11: Rodzic widzi postępy dziecka (stage 2)
- **Outcome:** A parent can add their children to their account and see their played minutes and snapshots, with no ranking of players; the child joins with a code and gives no e-mail.
- **Change ID:** podglad-dziecka-dla-rodzica
- **PRD refs:** FR-008, US-07, ADR 0004
- **Prerequisites:** F-02, S-04
- **Parallel with:** S-12, S-14, S-16
- **Blockers:** —
- **Unknowns:** Parent view proven by test N2 (at least half of the parents open the summary, no pressure on children) — Owner: owner — Block: yes
- **Risk:** Parents may use the view to push the child; the view must support, not compare.
- **Status:** blocked

### S-12: Nauczyciel dodaje uczniów (stage 2)
- **Outcome:** A teacher can create an account and add students by code; a student under 16 is added only in the way the lawyer confirmed.
- **Change ID:** konto-nauczyciela-i-uczniowie
- **PRD refs:** FR-009, US-07, ADR 0004
- **Prerequisites:** F-02
- **Parallel with:** S-11, S-14, S-16
- **Blockers:** —
- **Unknowns:** Whether a teacher may add a student under 16 without the parent's consent: the teacher invites and the parent approves, or the school is the data controller under a contract (legal consultation O1) — Owner: owner (lawyer) — Block: yes
- **Risk:** The consent model decides whether children's data may be stored at all.
- **Status:** blocked

### S-13: Narzędzie nauczyciela: podgląd postępów (stage 2)
- **Outcome:** A teacher sees their students' played minutes and snapshots in a separate browser view, free at first, with no class ranking and no new screens in the player app.
- **Change ID:** narzedzie-nauczyciela
- **PRD refs:** FR-009, US-07, ADR 0004
- **Prerequisites:** S-12, S-04
- **Parallel with:** S-11, S-14, S-16
- **Blockers:** —
- **Unknowns:** Teacher tool proven by test N1 (3 of 5 teachers use it every week and can name what they changed) — Owner: owner — Block: yes
- **Risk:** A platform for teachers pulls the product towards school; the player app must stay a game, not a task log.
- **Status:** blocked

### S-14: Grupy i klasy zamknięte (stage 2)
- **Outcome:** An adult can create a closed group or class for shared playing, with no public profiles and no messages between children.
- **Change ID:** grupy-zamkniete
- **PRD refs:** FR-008, FR-009, FR-005, US-07, ADR 0004
- **Prerequisites:** F-02
- **Parallel with:** S-11, S-12, S-13, S-16
- **Blockers:** —
- **Unknowns:** Whether a closed group made by an adult meets the rules for protecting minors (legal consultation O1) — Owner: owner (lawyer) — Block: yes
- **Risk:** Groups invite chat between children; the product allows none.
- **Status:** blocked

### S-15: Wspólna biblioteka nagrań (stage 2)
- **Outcome:** Members of a group can share recordings in a library and overdub onto each other's tracks; children's recordings are heard only by group members, the parent and the teacher.
- **Change ID:** wspolna-biblioteka-nagran
- **PRD refs:** FR-004, US-03, ADR 0004, ADR 0006
- **Prerequisites:** S-14, S-07
- **Parallel with:** S-11, S-13, S-16
- **Blockers:** —
- **Unknowns:** Legal basis, retention and deletion of children's recordings on a server (legal consultation O1) — Owner: owner (lawyer) — Block: yes
- **Risk:** Children's voices stored on a server carry the highest privacy risk of the product.
- **Status:** blocked

### S-16: Więcej utworów i stylów (stage 2)
- **Outcome:** A player can choose from more pieces and styles for the backing track; repertoire stays public-domain melodies and the owner's own arrangements.
- **Change ID:** wiecej-utworow-i-stylow
- **PRD refs:** FR-002, US-01
- **Prerequisites:** S-01
- **Parallel with:** F-02, S-11, S-12, S-13, S-14
- **Blockers:** —
- **Unknowns:** Decision point A reached (F1 passed and F3 or F4 passed) — Owner: owner — Block: yes; Whether chord progressions alone are free of copyright in Poland (legal consultation) — Owner: owner (lawyer) — Block: no (needed before publishing repertoire)
- **Risk:** More content without a proven core is wasted if F1 fails.
- **Status:** blocked

### S-17: Aplikacja w sklepach (stage 3)
- **Outcome:** A player can install Grajek from an app store, in the form test T1 showed is needed (the installable web app, a native wrapper or a native audio module).
- **Change ID:** opakowanie-do-sklepow
- **PRD refs:** FR-012, ADR 0003
- **Prerequisites:** S-01
- **Parallel with:** S-19
- **Blockers:** —
- **Unknowns:** Result of test T1: installable web app is enough / a native wrapper is needed / a native audio module is needed — Owner: owner of T1 — Block: yes; Decision point B reached (value proven) — Owner: owner — Block: yes; Store rules for apps for children and payments (legal consultation) — Owner: owner (lawyer) — Block: no
- **Risk:** A native audio module is a large cost that changes the plan of this stage.
- **Status:** blocked

### S-18: Pierwsza płatna oferta (stage 3)
- **Outcome:** A first paid offer exists for the group chosen after value is proven (teacher, family or group), and the free player app is unchanged.
- **Change ID:** pierwsza-oferta-platna
- **PRD refs:** FR-012
- **Prerequisites:** S-17
- **Parallel with:** S-19
- **Blockers:** —
- **Unknowns:** Who pays, for what and how much (decided after decision point B) — Owner: owner — Block: yes
- **Risk:** Paid features must not break ADR 0002 (no currency or shop of rewards) or put the free core behind a payment.
- **Status:** blocked

### S-19: Biblioteka nut z transpozycją (stage 3)
- **Outcome:** A player can open a piece of sheet music from a library, shown transposed for their instrument.
- **Change ID:** biblioteka-nut-z-transpozycja
- **PRD refs:** FR-013, ADR 0007
- **Prerequisites:** S-01
- **Parallel with:** S-17, S-18
- **Blockers:** —
- **Unknowns:** Decision point B reached (value proven) — Owner: owner — Block: yes; Current status of the libraries named in the research for display and transposition — Owner: planning of this slice — Block: no
- **Risk:** Rights to the sheet music of the repertoire; stored format and transposition must agree for every instrument.
- **Status:** blocked

### S-20: Drugi głos do utworu (stage 3)
- **Outcome:** A player can add a second voice to a piece, generated by rules and approved by hand before publication.
- **Change ID:** drugi-glos-do-utworu
- **PRD refs:** FR-013, ADR 0007
- **Prerequisites:** S-19
- **Parallel with:** S-17, S-18
- **Blockers:** —
- **Unknowns:** Who approves second voices by hand before publication — Owner: owner — Block: no
- **Risk:** A second voice that is harmonically wrong teaches the wrong thing.
- **Status:** proposed

### S-21: Marketplace kursów i ścieżek (stage 4)
- **Outcome:** Musicians and teachers can sell courses, backing tracks and tracks to overdub in a marketplace, started with 2-3 courses commissioned from musicians the owner knows.
- **Change ID:** marketplace-kursow-i-sciezek
- **PRD refs:** FR-014, FR-004
- **Prerequisites:** S-18
- **Parallel with:** —
- **Blockers:** —
- **Unknowns:** Which 2-3 courses are commissioned and from whom — Owner: owner — Block: yes; How a marketplace squares with ADR 0002 (no shop of rewards) — Owner: owner — Block: no
- **Risk:** A marketplace without an audience will not attract creators; the owner's own audience is the starting point.
- **Status:** blocked

### S-22: Wyjście poza Polskę (stage 4)
- **Outcome:** Players in another country can use Grajek in their own language, with the legal documents of that country.
- **Change ID:** wyjscie-poza-polske
- **PRD refs:** FR-015
- **Prerequisites:** S-21
- **Parallel with:** —
- **Blockers:** —
- **Unknowns:** Which country comes first — Owner: owner — Block: yes
- **Risk:** Law on children's data differs by country; the Polish consultation does not carry over.
- **Status:** blocked

## Backlog Handoff

Rows are slices of issue #26, built in later runs of that issue in this order (not new issues).

| Roadmap ID | Change ID | Suggested issue title | Depends on | Ready for rs-plan | Notes |
|---|---|---|---|---|---|
| F-01 | zagrane-minuty-z-mikrofonu | [F-01] Played minutes counted from the microphone | — | Yes | Foundation; the main measure of PRD v2. Starts with S-01 in the chain. |
| F-02 | konto-doroslego-i-kod-dolaczenia | [F-02] Adult-created account and join code | — | No | Blocked until O1 is answered and decision point A is reached. Not needed for stage 1. |
| S-01 | graj-z-podkladem | [S-01] Graj: backing track from the start screen | F-01 | No | North star. Prototype for F1 (with S-02). |
| S-02 | podpowiedz-dzwiekow-do-akordu | [S-02] Notes that fit the current chord, for the player's instrument | S-01 | No | With S-01 completes the F1 prototype. |
| S-03 | zagraj-odpowiedz | [S-03] "Play an answer" game | S-02 | No |  |
| S-04 | migawka-po-graniu | [S-04] Snapshot after each session (rules only) | S-01 | No | Version 2 of test F2. |
| S-05 | raport-tygodniowy | [S-05] Weekly progress report (rules only) | S-04 | No |  |
| S-06 | dograj-sie-do-podkladu | [S-06] Overdub: record a track to the backing track | S-01 | No | Needed by test F3. |
| S-07 | dograj-sie-do-cudzego-nagrania | [S-07] Overdub onto another person's track | S-06 | No | Needed by test F3 (a group overdubs to a professional's track). |
| S-08 | razem-w-jednym-pokoju | [S-08] Together: shared tempo, start and chords in one room | S-01 | No | Needed by test F4. |
| S-09 | sprawdz-melodie | [S-09] Check a specific melody against its notes (option) | S-01 | No | Nice-to-have. Last in stage 1. |
| S-10 | raport-pisany-przez-model | [S-10] Report written by a model from numbers | S-05 | No | Version 3 of test F2. Dropped if rules match the model. |
| S-11 | podglad-dziecka-dla-rodzica | [S-11] Parent: add children and see their progress | F-02, S-04 | No | Depends on F-02 (blocked). |
| S-12 | konto-nauczyciela-i-uczniowie | [S-12] Teacher: add students by code | F-02 | No | Depends on F-02 (blocked). |
| S-13 | narzedzie-nauczyciela | [S-13] Teacher tool: students' progress in a browser view | S-12, S-04 | No | Built only if N1 passes (stage 2 of the plan). |
| S-14 | grupy-zamkniete | [S-14] Closed groups and classes created by an adult | F-02 | No | Depends on F-02 (blocked). |
| S-15 | wspolna-biblioteka-nagran | [S-15] Shared library of recordings for groups | S-14, S-07 | No | Depends on S-14 (blocked) and S-07. |
| S-16 | wiecej-utworow-i-stylow | [S-16] More pieces and styles | S-01 | No | Gated by decision point A so that no stage 2 content is built before stage 1 tests report. |
| S-17 | opakowanie-do-sklepow | [S-17] Packaging for app stores | S-01 | No | Gated by T1 and decision point B. |
| S-18 | pierwsza-oferta-platna | [S-18] First paid offer | S-17 | No | Monetization is postponed until value is proven. |
| S-19 | biblioteka-nut-z-transpozycja | [S-19] Sheet music library with transposition | S-01 | No | Stage 3. |
| S-20 | drugi-glos-do-utworu | [S-20] Second voice for a piece | S-19 | No | Waits for S-19. |
| S-21 | marketplace-kursow-i-sciezek | [S-21] Marketplace for courses, backing tracks and tracks to overdub | S-18 | No | Waits for S-18 (blocked). |
| S-22 | wyjscie-poza-polske | [S-22] Another country | S-21 | No | Last item of the plan. |

## Open Roadmap Questions

From PRD v2 (verbatim in substance):

1. **Who is the lawyer for O1 and by when.** Until then tests N1, N2 and anything storing children's data on a server cannot start. — Owner: owner. Block: yes for F-02, S-10, S-12, S-14, S-15 (they carry the unknown); no for the rest of stage 1.
2. **In which order instruments are checked in T2.** Everyone can play from the start; the order only decides where the note description is verified first. — Owner: owner. Block: no.
3. **Which model provider writes the reports.** One provider's terms exclude apps likely to be used by people under 18. — Owner: owner. Block: yes for S-10 only.
4. **Who pays, for what, and how much.** Postponed until value is proven. — Owner: owner. Block: yes for S-18.
5. **Whether chord progressions alone are free of copyright in Poland.** Needs legal confirmation. — Owner: owner (lawyer). Block: no for building; yes before publishing repertoire.
6. **Who owns each test and its time limit.** The cards carry empty owner fields until the owner names people. — Owner: owner. Block: no.
7. **How the stage 4 marketplace squares with ADR 0002 (no shop of rewards).** — Owner: owner. Block: no until S-21.
8. **FR-011 to FR-015 and the user stories were derived from the issue's product description.** — Owner: owner. Block: no.

New, across slices:

9. **How the first-stage measures (played minutes, return in the second and fourth week) are collected while data stays on the phone.** Participants may hand in a weekly summary by hand. — Owner: owner of F1. Block: no.
10. **Decision point A and decision point B are answered on the issue by the owner**, from the results of the tests, because only the owner can read them. — Owner: owner. Block: yes for the slices that carry them (F-02, S-16, S-17, S-19).
11. **How phones in one room find each other for Together without an account.** — Owner: planning of S-08. Block: no.

## Parked

- Chat with an AI assistant — AI only writes reports from numbers (ADR 0005).
- Playing together live over the internet — the required delay cannot be met on phones (ADR 0006).
- Rankings and comparisons between players — a player is compared only with themselves (ADR 0002).
- Paid features in stage 1 and 2 — monetization waits until value is proven.
- A curriculum that mirrors music school — the product is for playing beyond school.
- Currency, a shop of rewards, unlockable and random rewards, streaks that reset (ADR 0002).
- Mapa przygody, and several profiles on one device — still out, as in PRD v1.
- Advertising — not part of this direction.
- Paid version of the teacher tool — decided only after decision point B.

## Done

- F-01 zagrane-minuty-z-mikrofonu — archived 2026-12-06 (context/archive/2026-12-06-zagrane-minuty-z-mikrofonu/)
- S-01 graj-z-podkladem — archived 2026-12-07 (context/archive/2026-12-07-graj-z-podkladem/)
- S-02 podpowiedz-dzwiekow-do-akordu — archived 2026-12-07 (context/archive/2026-12-07-podpowiedz-dzwiekow-do-akordu/)
- S-03 zagraj-odpowiedz — archived 2026-12-08 (context/archive/2026-12-08-zagraj-odpowiedz/)
- S-04 migawka-po-graniu — archived 2026-12-08 (context/archive/2026-12-07-migawka-po-graniu/)
- S-05 raport-tygodniowy — archived 2026-12-08 (context/archive/2026-12-08-raport-tygodniowy/)
- S-06 dograj-sie-do-podkladu — archived 2026-12-08 (context/archive/2026-12-08-dograj-sie-do-podkladu/)
- S-07 dograj-sie-do-cudzego-nagrania — archived 2026-12-08 (context/archive/2026-12-08-dograj-sie-do-cudzego-nagrania/)
- S-08 razem-w-jednym-pokoju — archived 2026-12-08 (context/archive/2026-12-07-razem-w-jednym-pokoju/)
- S-09 sprawdz-melodie — archived 2026-12-08 (context/archive/2026-12-08-sprawdz-melodie/)
