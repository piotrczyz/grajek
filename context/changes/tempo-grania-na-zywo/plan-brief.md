# Live tempo in Graj, Dograj się and Razem — Plan Brief
Plan: `context/changes/tempo-grania-na-zywo/plan.md` · issue text: `change.md` (issue #80) · reference draft: `origin/claude/project-thread-ahifyt` (6e69c81)

## What & why
Players see the tempo they actually play (BPM) next to the set tempo, through one shared component in Graj, Dograj się and Razem. The tempo is read from note starts in the microphone signal on the phone; it is meaningful only when the backing is not on the speaker, so the player says where the backing sounds (speaker, headphones, no backing in Graj and Razem).

## Starting point
Graj and Dograj already open the microphone; Razem opens none and has no controls while playing. The Graj engine has no mute. The minutes counter cannot be told the room changed. An untested draft of the tracker, listener, component and first wiring exists on a remote branch. PR #79 (built-in microphone with headphones) is the base of this branch.

## Desired end state
See plan.md. Speaker (default): no number, a note says what to change. Headphones or no backing: a number after about 5 s, refreshed about once a second, next to the set tempo; a neutral message when unclear. Razem opens the microphone only after headphones or no backing is chosen and shows the tempo of the whole room.

## Complexity
HIGH — three modes, a new audio signal-processing module, a new microphone use in Razem (permission and iOS timing), a mute added to the backing engine and a change to the minutes counter's room learning. Mitigated by cutting four stacked increments of two phases each and by reusing a reference draft.

## Key decisions made
| Decision | Choice | Why | Source |
|---|---|---|---|
| rs-research | Skipped (Jev p=0.30) | Jev was sure enough to say no; the draft and the code were read directly | Jev (p=0.30) |
| rs-frame | Skipped | Jev unsure; the issue is spec-complete (7 FR, 8 AC) and states observations from the spike, not a cause to verify | Auto |
| Areas | One area, A1 live tempo, cut into 4 linear increments: core, Graj, Dograj, Razem | Areas block from the orchestrator; modes share the component, only Razem needs Graj's `setMuted` | Orchestrator |
| Reuse of the draft | Take `src/tempo/` from 6e69c81 as base, add tests, correct on review | Issue: "use it as a reference or replace it"; code read confirms the structure matches the three sessions | Issue |
| Method and constants | Spike's method unchanged (flux, autocorrelation 8 s, median of 3, hide below 0.15, set tempo as hint) | Issue technical notes; no phone recordings to retune on | Issue |
| Where the tempo is read | Tap the open mic source with the existing recorder worklet; no second microphone | FR-006: build on PR #79, no second solution; worklet is precached (offline) | Issue |
| Output choice | Per session, default speaker, not persisted | FR-007 preserved; storing it was not requested | Auto |
| Dograj choices | Speaker and headphones only, locked while a take runs, chosen before recording | Issue: no backing only for Graj and Razem; the listener starts with the take | Issue |
| Dograj hint | Set tempo only when the base is the app's backing; none for someone else's track | Tempo of a track is unknown; half or double possible (issue open question) | Issue |
| Graj "no backing" | `engine.setMuted`: gain ramp, chord clock keeps running; the answer game is off and unavailable while muted | The game needs the sound; the clock keeps the return seamless | Auto |
| AC-08 | `relearnRoom()` on the minutes counter 300 ms after the backing returns to the speaker | Otherwise the returning backing is counted as playing (counter learns an ambient floor, `heard.ts`) | Auto |
| Razem microphone | Opened inside the tap only on headphones or no backing; closed on speaker and on end; late-opening mic closed at once | AC-07; iOS needs getUserMedia inside the gesture | Issue |
| Razem reference tempo | The room's tempo; group note telling everyone to choose the same | AC-03 / FR-005: the phone hears the whole group | Issue |
| Existing Razem expectations | "No microphone" and "no controls" tests and e2e rewritten: still no mic or network on the speaker, style/tempo/key still locked | Issue Constraints: both change on purpose | Issue |
| Interface | One `TempoMeter` on `.poster-panel` and the Graj radiogroup look; new classes in `poster.css`, one row in the design document | AGENTS.md and design-system.md (reuse shared patterns) | Auto |
| Consult | None needed | Every question had one recommended option on the issue or the code | Auto |

## Scope
In: shared component, tracker, listener, output choice, wiring in the three modes, Razem microphone on demand, mute in Graj/Razem, minutes counter relearn, updated Razem tests. Out: grading, backing following the player, storing the tempo, echo cancellation, tuning on phone recordings, remembering the choice, "no backing" in Dograj.

## Increments at a glance
| # | Delivers | Depends on | User-visible | Key risk |
|---|---|---|---|---|
| 1 | `src/tempo/` tracker, listener, `TempoMeter`, styles | — | no | thresholds tuned on synthetic takes only |
| 2 | Graj: output choice, mute, relearn, tempo | 1 | yes | counter learns the room again; played minutes must not change |
| 3 | Dograj: headphones choice, tempo during a take | 2 | yes | the saved take must stay identical |
| 4 | Razem: microphone on demand, group tempo, updated tests | 3 | yes | microphone inside the tap; iPhone volume/timing |

## Open risks & assumptions
- decision-to-verify: the speaker / headphones / no backing choice is a proposal from the spike, not confirmed by the client.
- decision-to-verify: tracker thresholds (confidence 0.15, search range) were tuned on synthetic takes, not phone recordings; clarinet-like quiet playing with a loud backing is only 20% right in the spike, hence the speaker rule.
- decision-to-verify: Dograj over someone else's track has no hint; the reading may be half or double.
- decision-to-verify: opening the microphone in Razem may change the backing's volume or timing on an iPhone; needs a device check (Manual 7.8).
- PR #79 is open and not tested on an iPhone with AirPods; every PR of this change is stacked on its branch.
- E2E runs only the specs touched; if the browser environment does not come up, mark `e2e-skipped` per rs-core §11.

## Success criteria (summary)
Unit tests prove AC-01 (within 4% of 90 BPM with set 100), AC-04, AC-05, AC-06, AC-07, AC-08 and that the saved take and played minutes do not change (AC-02); Playwright specs for the three modes; Manual checks on a phone with a real instrument, an iPhone and a group.
