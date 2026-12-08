---
change_id: zagrane-minuty-z-mikrofonu
title: Played minutes counted from the microphone
status: archived
created: 2026-12-06
updated: 2026-12-06
archived_at: 2026-12-06T22:52:34Z
---

## Notes

https://github.com/piotrczyz/grajek/issues/26

Roadmap slice: F-01 (context/foundation/roadmap.md)

Scope answer from the issue owner (comment on #26, "2" = option 2): build only the first slice (F-01) for now and wait for review before the next ones. Nothing from S-01 onward.

Slice entry (verbatim from context/foundation/roadmap.md):

### F-01: Zagrane minuty z mikrofonu (stage 1)
- **Outcome:** The app can tell when the player's instrument is heard through the microphone and counts those played minutes for each session, kept on the phone.
- **Change ID:** zagrane-minuty-z-mikrofonu
- **PRD refs:** FR-006, US-05, ADR 0003
- **Prerequisites:** —
- **Parallel with:** F-02
- **Blockers:** —
- **Unknowns:** Whether the installable web app keeps the microphone and a backing track working together on iPhone and Android (test T1) — Owner: owner of T1 — Block: no (the minutes counter is built either way; T1 decides the packaging in stage 3)
- **Risk:** Background noise and a backing track from the speaker can be counted as playing; the main measure is only as good as this detection.
- **Status:** ready
- **Unlocks:** S-01, S-04 and every measure of PRD v2 (the main measure and the return measure are counted from played minutes); the T1 and T2 tests.

Constraints from the orchestrator: preserve the existing practice log and the hidden spike (`?spike=nuty`); data stays on the device (ADR 0001 without account); ADR 0002 applies (no currency, rankings, streaks, no grading); reuse the spike's microphone/recognition code where it fits; plan in as few increments as sensible.
