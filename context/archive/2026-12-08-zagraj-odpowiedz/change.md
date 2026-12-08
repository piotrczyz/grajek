---
change_id: zagraj-odpowiedz
title: Play an answer game with no right or wrong answer
status: archived
created: 2026-12-08
updated: 2026-12-08
archived_at: 2026-12-08T17:39:45Z
---

## Notes

### S-03: Zabawa „zagraj odpowiedź” (stage 1)
- **Outcome:** A player can play the "play an answer" game: the app plays a short phrase and the player answers in their own way, with no right or wrong answer.
- **Change ID:** zagraj-odpowiedz
- **PRD refs:** FR-011, US-02
- **Prerequisites:** S-02
- **Parallel with:** S-04, S-05, S-06, S-07, S-08, S-09, F-02
- **Blockers:** —
- **Unknowns:** —
- **Risk:** The game can feel like an exam if the app reacts to the answer as right or wrong.

https://github.com/piotrczyz/grajek/issues/26

Roadmap slice: S-03 (context/foundation/roadmap.md)

Owner directions (issue #26, comments of 2026-12-07 and 2026-12-08): build every unblocked stage-1 slice without waiting for a review of each, each as its own PR stacked on the slice it depends on; do not build S-10. The game must never react to the answer as right or wrong. Keep the practice log and existing screens working; PRD v2 rules apply (no account, data stays on the phone, no gamification per ADR 0002).
