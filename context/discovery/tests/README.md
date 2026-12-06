# First-stage test cards

One card per test, each runnable as written. Source: section 8 of [master-plan-v0.2.md](../wizja-2/master-plan-v0.2.md) (the approved direction, it wins over older files), PRD: [prd-v2.md](../../prd/prd-v2.md). Recruitment for all tests: pupils and teachers of a music school and professional musicians, through the owner.

| Card | Test | Question in one line | Needs (roadmap) |
|---|---|---|---|
| [F1](F1-playing-with-a-backing-track.md) | Playing with a backing track | Do people play more with a backing track and note suggestions than without Grajek? | F-01, F-02, S-01, S-02 |
| [F2](F2-snapshot-after-playing.md) | Snapshot | Does a snapshot make people want to play again, and does a model add anything over rules? | S-04, S-10 |
| [F3](F3-overdub.md) | Overdub | Do groups finish recording tracks to a shared backing track and ask for another piece? | S-06, S-07 |
| [F4](F4-together-in-one-room.md) | Together in one room | Does the mode have to listen, or is shared tempo and chords enough? | S-08 |
| [N1](N1-teacher-tool.md) | Teacher tool | Does seeing students' progress help a teacher in their work? | O1 first |
| [N2](N2-parent-view.md) | Parent view | Do parents open a weekly summary, without children playing under pressure? | O1 first, F1 |
| [T1](T1-backing-track-and-microphone.md) | Backing track and microphone together | Is the installable web app enough, or is a native wrapper or module needed? | F-02, S-01 |
| [T2](T2-recognizing-notes-in-free-playing.md) | Recognizing notes in free playing | Per instrument: is the description of a session true? | F-02, S-04 |
| [O1](O1-legal-consultation.md) | Legal consultation and documents | What must be settled before a child's data reaches a server? | none |

The questions for the lawyer are in [O1-questions-for-the-lawyer.md](O1-questions-for-the-lawyer.md).

## Rules that hold for every card

- **All thresholds are proposals.** The owner approves them before the test starts, not after the results. Every card has an approval line to fill in; a test does not start with it empty.
- **Owner:** the field stays empty until the owner names a person (PRD v2, Open Question 6).
- **Time limit:** the duration given is a proposal, taken from the master plan where it gives one. The calendar dates are set by the owner when the owner is named.
- **Data:** in stage 1 playing data stays on the phone. Any test in which a child's data would reach a server (F2 with a model for children, F3 with recordings in the cloud, N1, N2) waits for O1.
- **No demand claim is proven** by writing these cards. A passed test is evidence for one question only.

## Order and decision points

1. Stage 1: F1, F2, F3, F4, T1, T2 run; O1 runs in parallel from the start; N1 and N2 run by hand after O1.
2. **Decision point A:** go on if F1 passes and F3 or F4 passes. If people do not play more, the core changes before anything else is built.
3. **Decision point B** (after stage 2): value is proven when players come back and play more minutes, and students with a teacher play more than without. Only then is it chosen what to charge for and whom.
