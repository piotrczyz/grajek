---
change_id: raport-tygodniowy
title: Weekly progress report built by rules from the player's snapshots
status: archived
created: 2026-12-08
updated: 2026-12-08
archived_at: 2026-12-08T17:48:11Z
---

## Notes

https://github.com/piotrczyz/grajek/issues/26

Roadmap slice: S-05 (context/foundation/roadmap.md)

### S-05: Raport postępu raz w tygodniu (stage 1)
- **Outcome:** Once a week a player gets a short progress report built from their snapshots, clearly marked as written by a program, without any language model and with no comparison to other players.
- **Change ID:** raport-tygodniowy
- **PRD refs:** FR-006, US-06, ADR 0005
- **Prerequisites:** S-04
- **Parallel with:** S-02, S-03, S-06, S-07, S-08, S-09, F-02
- **Blockers:** —
- **Unknowns:** —
- **Risk:** A weekly report can read as pressure when a week was empty; it needs a neutral wording for that case.
- **Status:** proposed

Owner directions (issue #26, comments of 2026-12-07 and 2026-12-08): build every unblocked stage-1 slice, each as its own PR stacked on the slice it depends on. Do NOT build S-10 (report written by a language model): this report is rules only, and nothing leaves the phone. Keep the practice log and existing screens working; PRD v2 rules apply (no account, no gamification per ADR 0002, no comparison with other players). Plan as few increments as sensible (one is fine).
