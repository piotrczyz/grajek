---
change_id: graj-z-podkladem
title: Graj - backing track from the start screen
status: archived
created: 2026-12-07
updated: 2026-12-07
archived_at: 2026-12-07T07:24:14Z
---

## Notes

Issue: https://github.com/piotrczyz/grajek/issues/26

Roadmap slice: S-01 (context/foundation/roadmap.md)

### S-01: Graj z podkładem (north star) (stage 1)
- **Outcome:** A player opens the app on one start screen, chooses Graj and their instrument, and hears a backing track generated from chords within a dozen or so seconds, with no registration and no setup; they can change the style, tempo and key for their instrument; played minutes are counted; the existing practice log stays reachable and unchanged.
- **Change ID:** graj-z-podkladem
- **PRD refs:** FR-001, FR-002, FR-010, US-01, US-08
- **Prerequisites:** F-01
- **Unknowns:** Which public-domain melodies and own arrangements the owner supplies for the starting piece, in 2-3 styles. Owner: owner. Block: no.
- **Risk:** The start screen can slow the practice log or hide it; the first sound takes longer than a dozen or so seconds on low-end phones. F-01 risk: a speaker backing track can be counted as playing.

### Owner directions on issue #26 (comment of 2026-12-07)
- S-01: for now use ONE public-domain melody in 2-3 styles as the starter piece; the owner will replace the repertoire later. Keep the piece data easy to swap (data, not code).
- Keep the existing practice log and the hidden spike ?spike=nuty working; PRD v2 rules apply: no account, one start screen with the three entries (Graj, Dograj się, Razem; only Graj needs to work in this slice; the other two entries may be absent or shown as not available yet, decide in the plan), first sound within a dozen or so seconds, ADR 0002, data on the device.
- The F-01 played-minutes counter exists (src/played-minutes/); S-01 should let it count played minutes during a Graj session if natural, without redoing F-01. Mind the roadmap's risk: a speaker backing track can be counted as playing.
- Plan as few increments as sensible (one is fine). Later slices (S-02, S-08, S-04, S-06, S-07, S-05, S-03, S-09) stack on this one.
