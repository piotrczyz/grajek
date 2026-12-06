# F4 — Together in one room

Stage 1. Source: [master-plan-v0.2.md](../wizja-2/master-plan-v0.2.md) section 8, F4; [ADR 0006](../decisions/0006-playing-together-not-live-over-internet.md). Needs the slice S-08.

## Question

Do the phones keep a shared tempo, and does the app recognize its own player's instrument when it also hears the neighbours? In short: does the Together mode have to listen at all, or is it enough that it keeps the tempo and the chords?

## Test

- 2-3 instruments in one room of a school, several phones.
- Two runs: one with listening on, one with only the shared tempo and chords and no listening.
- Measure: drift of the shared start and tempo between phones over one piece; and, in the listening run, whether each phone counts only its own player's minutes and notes.

## Pass threshold (proposal, approved by the owner before the test starts, not after the results)

The plan gives an outcome, not a pass mark: the decision is whether Together listens at all or only keeps tempo and chords. Proposed reading, with the numbers to be proposed by the test owner and approved by the owner before the test: (a) if the phones hold a shared tempo and each phone attributes the heard instrument correctly in most sessions, Together listens; (b) if the tempo holds but own-instrument attribution fails, Together only keeps tempo and chords; (c) if the tempo does not hold on ordinary phones, Together is not built as planned.

- Approved by: ______  Date: ______

## Owner

(empty until the owner names a person)

## Time limit

Proposal: one session in one room (about half a day) and 1 week to write up. Calendar dates are set by the owner.

## Decision after a failure

If outcome (b), Together is built as a mode that leads (tempo, start, chords) and does not listen; played minutes in the room are counted per phone only when the phone's own instrument is clearly heard. If outcome (c), Together is not built in stage 2 and the "playing together" proof rests on F3: decision point A needs F1 and F3 to pass.
