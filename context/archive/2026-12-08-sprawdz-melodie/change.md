---
change_id: sprawdz-melodie
title: Check a specific melody against its notes, as an option inside Graj
status: archived
created: 2026-12-08
updated: 2026-12-08
archived_at: 2026-12-08T00:00:00Z
---

## Notes

### S-09: Sprawdź konkretną melodię (stage 1)
- **Outcome:** A player who wants to play a specific melody can check their playing against its notes; today's hidden prototype becomes an option on the start screen.
- **Change ID:** sprawdz-melodie
- **PRD refs:** FR-007, ADR 0003
- **Prerequisites:** S-01
- **Parallel with:** S-02, S-03, S-04, S-05, S-06, S-07, S-08, F-02
- **Blockers:** —
- **Unknowns:** —
- **Risk:** The option must not turn the start screen into a fourth entry; it stays inside Graj.
- **Status:** proposed

https://github.com/piotrczyz/grajek/issues/26

Roadmap slice: S-09 (context/foundation/roadmap.md)

Owner directions (issue #26, comments of 2026-12-07 06:57 and 2026-12-08): build every unblocked stage-1 slice without waiting for a review of each, each as its own PR stacked on the slice it depends on. S-09 is a nice-to-have option, last in stage 1: keep it small and optional, reachable without crowding the start screen. Keep the practice log, the spike and existing screens working; PRD v2 rules apply (no account, data stays on the phone, no gamification per ADR 0002). Plan as few increments as sensible (one is fine).
