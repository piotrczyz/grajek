---
change_id: razem-w-jednym-pokoju
title: Together in one room - shared start, tempo and chords
status: archived
created: 2026-12-07
archived_at: 2026-12-09T07:27:37Z
updated: 2026-12-09
---

## Notes

Issue: https://github.com/piotrczyz/grajek/issues/26

Roadmap slice: S-08 (context/foundation/roadmap.md)

### S-08: Razem w jednym pokoju (stage 1)
- **Outcome:** Several players in one room can start together and follow the same tempo and chords on their own phones; the sound travels through the air and no audio is sent over the network.
- **Change ID:** razem-w-jednym-pokoju
- **PRD refs:** FR-005, US-04, ADR 0006
- **Prerequisites:** S-01
- **Unknowns:** Whether the mode must listen at all or only keep tempo and chords (test F4) - Owner: owner of F4 - Block: no (the first build only leads: tempo, start, chords)
- **Risk:** Phones may not keep a shared tempo; how phones find each other without an account is open and left to planning.

### Owner directions on issue #26 (comment of 2026-12-07)
- S-08: the first version ONLY LEADS (shared tempo, shared start, the same chords on every phone), WITHOUT listening. No microphone use in Together, no audio sent over the network (ADR-0006).
- Roadmap open question 11 (how phones in one room find each other without an account) is left to planning: decide and record it in Key decisions. Consider what works with the current stack: static installable PWA on Firebase Hosting, Firestore already used by telemetry (context/foundation/tech-stack.md, firestore.rules); weigh the data-stays-on-device rule ADR 0001 for users without an account, a room code, no personal data, no recordings; a server-less alternative if one is realistic; keep the security rules tight and any rules change deliberate. If the choice changes a backend contract or security boundary, consult rs-advisor.
- Keep the practice log and the ?spike=nuty spike working; PRD v2 rules apply (no account, ADR 0002: no rankings or gamification).
- S-08 is a sibling of S-02 and stacks on S-01 only (branch feat/graj-z-podkladem/1). The start screen has a disabled "Razem" entry that S-08 switches on.
- Plan as few increments as sensible (one if it fits, otherwise stacked increments).
