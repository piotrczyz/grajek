---
change_id: migawka-po-graniu
title: Snapshot after playing (rules only)
status: archived
created: 2026-12-07
updated: 2026-12-08
archived_at: 2026-12-08T00:00:00Z
---

## Notes

https://github.com/piotrczyz/grajek/issues/26

Roadmap slice: S-04 (context/foundation/roadmap.md)

### Slice S-04: Migawka po graniu (stage 1)

- **Outcome:** Right after a session a player gets a snapshot computed by rules on the phone: minutes played, tempo, notes and scale used (for one-note-at-a-time instruments; for chord instruments minutes and tempo only), what changed since last time and one suggestion; when recognition is uncertain it says so.
- **PRD refs:** FR-006, US-05, ADR 0003, ADR 0005
- **Prerequisites:** S-01
- **Parallel with:** S-02, S-03, S-06, S-08, S-09, F-02
- **Unknowns:** In which order instruments are checked for note description (test T2) — Owner: owner — Block: no (everyone can play from the start)
- **Risk:** A wrong description of the notes reads as a judgement; the snapshot must stay readable from a music stand and independent of colour.

### Owner directions (issue #26, comment of 2026-12-07)

All unblocked stage-1 slices are built, each as its own PR stacked on its dependency (order S-01, S-02, S-08, S-04, S-06, S-07, S-05, S-03, S-09). S-04 is a sibling of S-02 and S-08 and stacks on S-01 only; S-05 (weekly report) will stack on this slice. S-10 (model-written report) is NOT built. No special directions for S-04 beyond the roadmap: rules only, on the phone, no model, no network, a rules-only snapshot must work (ADR 0005), uncertain recognition says it could not recognise instead of guessing, describe and suggest without judging (no wrong notes), readable from a music stand, no reliance on red/green, marked as written by a program. Keep the practice log and the ?spike=nuty spike working. Design the stored snapshot so S-05 can build the weekly report from stored snapshots and so test F2's version "rules only" is this one. Plan as few increments as sensible.
