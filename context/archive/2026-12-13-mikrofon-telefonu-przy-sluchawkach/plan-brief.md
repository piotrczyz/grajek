# Built-in microphone with headphones connected — Plan Brief
Full plan: `context/changes/mikrofon-telefonu-przy-sluchawkach/plan.md` · issue text: `change.md` (issue #78)

## What & why
With headphones that have a mic (AirPods, wired headset), the system default input may be the headset mic, and Bluetooth then degrades playback and recording. `openMic` should record from the phone's built-in mic and leave playback in the headphones, falling back to today's behaviour when it cannot.

## Complexity
LOW — one function (`src/spike-nuty/audio/mic.ts`) and its test file, one increment, one phase. The risk is platform behaviour (iOS, Bluetooth) that cannot be verified without a device; the code risk is small because every failure path returns the original stream.

## Key decisions made
| Decision | Choice | Why | Source |
|---|---|---|---|
| Where to change | Only `openMic`; callers, recorder and `alignMsOf` untouched | All modes call it (`listener.ts:130`, `session.ts:114`, `MelodyCheckScreen.tsx:197`); `alignMsOf` reads the active track | Issue |
| Selection approach | Open default stream first, then enumerate, then re-open with `deviceId: {exact}` when the default is a headset and a built-in input is found | Labels and ids exist only after permission; localized | Consult |
| Classifier | Positive built-in label match plus veto on external-looking labels (bluetooth, airpods, headset, buds, usb); no match means fallback | A wrong match only costs a silent fallback (FR-003); a negative-only pattern could pick virtual or car devices | Consult |
| Fallback safety | Keep first stream until second is confirmed (track `deviceId` equals requested); upgrade step never throws | Preserves FR-003, FR-005 and `MicError` mapping | Consult |
| No headphones | One `getUserMedia` call, as today | Guardrail: no slower start (AC-05) | Issue |
| Voice processing | Second call repeats echoCancellation/noiseSuppression/autoGainControl false | Preserved constraint | Issue |
| Bluetooth delay, picker, output choice, tip text | Not touched | Explicit non-goals | Issue |
| UI / design-system | No UI change, so `design-system.md` checks do not apply | Issue: no UI change planned | Issue |
| Research / frame | Skipped: one choke point read directly; the issue is a feature with observed behaviour, and the platform question cannot be settled from code (Jev unavailable, dry mode) | `mic.ts:42`, `change.md` Open questions | Auto |
| Increments | One increment, one phase; User-visible `yes` (what the player hears and records changes) | Single file pair | Orchestrator (one area A1) |

## Scope
In: `openMic` selection logic and its unit tests. Out: everything in the issue's non-goals.

## Increments at a glance
| # | Delivers | Depends on | User-visible | Key risk |
|---|---|---|---|---|
| 1 | Built-in mic preferred when a headset is the default | — | yes | iOS may reroute output once the built-in mic is chosen; labels may match no pattern |

## Open risks & assumptions
- decision-to-verify: built-in label patterns are guesses until the client tests on iPhone with AirPods; on Android Chrome the feature may often fall back silently.
- decision-to-verify: whether iOS keeps the sound in the AirPods after the built-in mic is chosen (issue open question); if not, a follow-up with a different design or a documented limit is needed.
- Takes on Bluetooth may be shifted against the backing (out of scope by the client's decision).

## Success criteria (summary)
Unit tests for the new cases and the existing ones pass; full test, lint, typecheck and build pass; the client confirms on an iPhone with AirPods (manual).
