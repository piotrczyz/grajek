---
change_id: podpowiedz-dzwiekow-do-akordu
title: Notes that fit the current chord, for the player's instrument
status: archived
created: 2026-12-07
updated: 2026-12-07
archived_at: 2026-12-07T07:38:38Z
---

## Notes

### S-02: Podpowiedź dźwięków pasujących do akordu (stage 1)
- **Outcome:** While the backing track plays, a player sees which notes fit the current chord, written for their instrument.
- **Change ID:** podpowiedz-dzwiekow-do-akordu
- **PRD refs:** FR-003, US-02, ADR 0007
- **Prerequisites:** S-01
- **Parallel with:** S-04, S-06, S-08, S-09, F-02
- **Blockers:** —
- **Unknowns:** —
- **Risk:** Written pitch differs per instrument (transposition); a wrong transposition shows wrong notes to the player.

https://github.com/piotrczyz/grajek/issues/26
Roadmap slice: S-02 (context/foundation/roadmap.md)

Owner direction (issue #26, comment of 2026-12-07): all unblocked stage-1 slices are built, each as its own PR stacked on its dependency (S-03 will stack on this slice). No special directions for S-02. Keep the practice log and the `?spike=nuty` spike working; PRD v2 rules apply (one start screen, no account, no gamification per ADR 0002, no judging of notes: in improvisation there are no wrong notes, suggestions only). The instrument choice from S-01 drives the transposition; keep the data (transposition table, scale choices) easy to extend. Plan as few increments as sensible (one is fine).
