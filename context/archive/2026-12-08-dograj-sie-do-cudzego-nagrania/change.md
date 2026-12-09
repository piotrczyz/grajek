---
change_id: dograj-sie-do-cudzego-nagrania
title: Overdub onto a track recorded by a friend or a teacher
status: archived
created: 2026-12-08
updated: 2026-12-08
archived_at: 2026-12-08T18:38:31Z
---

## Notes

### S-07: Dograj się do nagrania kolegi lub nauczyciela (stage 1)
- **Outcome:** A player can load a track recorded by a friend or a teacher, record their own track to it and listen to the whole; the track is handed over by hand and no recording is sent to a server.
- **Change ID:** dograj-sie-do-cudzego-nagrania
- **PRD refs:** FR-004, US-03, ADR 0006
- **Prerequisites:** S-06
- **Parallel with:** S-02, S-03, S-04, S-05, S-08, S-09, F-02
- **Blockers:** —
- **Unknowns:** —
- **Risk:** Handing a track over by hand may be the point where groups stop (test F3).

https://github.com/piotrczyz/grajek/issues/26

Roadmap slice: S-07 (context/foundation/roadmap.md)

Owner directions (issue #26, comments of 2026-12-07 06:57 and 2026-12-08): build every unblocked stage-1 slice without waiting for a review of each, each as its own PR stacked on the slice it depends on. Stage 1 has no accounts and no server for recordings (shared group libraries are S-15, stage 2): the friend's or teacher's track reaches the phone as a file the player opens or shares into the app; nothing is uploaded. Keep existing screens working; PRD v2 rules apply (no account, recordings stay on the phone, no judging). Plan as few increments as sensible (one is fine).
