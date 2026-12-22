# Live tempo in Graj, Dograj się and Razem — Implementation Plan

## Overview

A player sees the tempo they are playing now (BPM) next to the tempo that was set, in Graj, Dograj się and Razem, through one shared component. The player says where the backing sounds (speaker, headphones, or no backing in Graj and Razem); the number is shown only for headphones or no backing, because a speaker drowns out a quiet instrument. Everything is computed on the phone from the microphone; no audio is sent or stored. The work builds on PR #79 (the phone's built-in microphone with headphones, `openMic`), it does not replace it, and it reuses the unfinished draft `6e69c81` on `origin/claude/project-thread-ahifyt` as a reference for `src/tempo/` and the wiring.

## Current State Analysis

Confirmed against the code (the issue text is in `change.md`):

- `src/tempo/` does not exist on this branch; it exists only in the draft commit (`git show origin/claude/project-thread-ahifyt:src/tempo/<file>`): `tracker.ts` (spectral flux, autocorrelation, reference-limited search), `listener.ts` (taps an open mic source with the Dograj recorder worklet), `TempoMeter.tsx`, `copy.ts`, `types.ts`. The draft has no tests of its own.
- `public/recorder-worklet.js:4,17` already posts `{samples}` chunks and understands `{type:'stop'}`; `src/dograj/audio/recorder.ts:26,74` exports `WorkletNodeLike`, `defaultRecorderDeps`, `loadRecorderWorklet`. The draft listener reuses them.
- Graj has two contexts, `backingCtx` and `listenerCtx` (`src/graj/session.ts:143-144`); the minutes listener opens the mic on `listenerCtx` (`src/played-minutes/listener.ts:141`, `startListening`). There is no hook that hands out the open mic source, and no way to tell the minutes counter that the room changed.
- The Graj engine keeps the master gain constant on purpose (`src/graj/audio/engine.ts:6-8`, `voices.ts:29,39`); it has no mute.
- Dograj opens the mic inside the tap (`src/dograj/session.ts:114`, `mic = await micPromise` at `:230`) and records on a worklet at `:266`. `TakeState` has no tempo. The screen keeps its controls visible while a take runs (`showControls = !finished`, draft `DograjScreen.tsx:453`), disabled through `locked`.
- Razem opens no microphone at all (`src/together/session.ts:3` header, `e2e/razem.spec.ts:4,54,72,97,113` assert no `getUserMedia` and no radio controls); `TogetherScreen.test.tsx` and `session.test.ts:366` ("no microphone, no network") describe that. These expectations change on purpose (issue, Constraints).
- `MIC_MESSAGES` (`src/played-minutes/index.ts`, used by `src/melodia/copy.ts:25`) holds the usual microphone explanations; `MicError.kind` is `denied | unavailable | other` (`src/spike-nuty/audio/mic.ts:4`).
- Style choice in Graj is the visual pattern for a radiogroup: `GrajScreen.tsx:247-259` (selected = yellow, `border-poster-highlight`).

## Desired End State

- One `TempoMeter` (`src/tempo/`) with a three-way "where does the backing sound?" choice and the reading, used identically in the three modes.
- Backing on the speaker (the default, as today): no number; the component names what to change (headphones, or turning the backing off where offered). Headphones or no backing: after about 5 s of playing a number appears next to the set tempo, refreshed about once a second; silence or irregular note starts show a short neutral message instead of a number.
- Graj: "no backing" mutes the backing but keeps the chord clock; the answer game is not available while the backing is off; returning the backing to the speaker does not count the backing as played minutes.
- Dograj się: the choice is made before recording (speaker or headphones) and is fixed while the take runs; the reading shows during the take; the saved take is unchanged.
- Razem: the microphone opens only after headphones or no backing is chosen (inside the tap), closes when the choice returns to the speaker and when the session ends; the tempo shown is that of the whole room. Style, tempo and key stay locked.
- A refused microphone shows the usual explanation and the mode keeps working.

### Key discoveries

- The tracker's search range depends on the set tempo as a hint (`REF_LOW/REF_HIGH`, draft `tracker.ts:34-35`); without a hint (Dograj over a track) it can return half or double (issue open question), accepted and documented.
- The draft's Razem `setOutput` calls `d.openMic(ctx)` synchronously inside `listen()`, so `getUserMedia` stays inside the tap (iOS); a test must keep that true.
- The minutes counter learns an ambient floor (`heard.ts`); a backing that returns to the speaker after being off would be read as playing unless the floor is learned again (draft `relearnRoom`, `RELEARN_DELAY_MS` 300 ms after the 40 ms unmute ramp).

## What we're NOT doing

- Grading the tempo, making the backing follow the player, storing the played tempo or adding it to the Migawka, cancelling the speaker's sound from the microphone signal.
- Persisting the output choice between sessions (not requested; it starts at the speaker, as today).
- A "no backing" choice in Dograj się (the base is what the player records over).
- Changing the played-minutes rules, the Dograj recording path or the shared start in Razem.
- Tuning the tracker on real phone recordings (needs a device; flagged as a risk).

## Implementation Approach

Reuse the draft's structure (tracker pure and sample-based; a listener that taps the already open mic with the recorder worklet; one props-driven component; per-mode session state `output` + `tempo`) and add what the draft lacks: tests, and corrections found on review. Alternatives rejected: a second microphone/solution for headphones (issue forbids; PR #79 covers it); computing on the main thread via `AnalyserNode` (sample-accurate onsets need the raw stream the worklet already gives, and the worklet is precached for offline); a separate component per mode (issue asks for one). The work is cut into four stacked increments along deployable seams: the shared core first (no wiring, nothing user-visible), then one mode per increment, with Graj before Razem because Razem reuses Graj's `engine.setMuted`.

## Increments

| # | Name | Phases | Depends on | User-visible | Status | PR |
|---|---|---|---|---|---|---|
| 1 | Tempo core and shared component | 1-2 | — | no | done | — |
| 2 | Tempo in Graj | 3-4 | 1 | yes | done | — |
| 3 | Tempo in Dograj się | 5-6 | 2 | yes | done | — |
| 4 | Tempo in Razem | 7-8 | 3 | yes | in-progress | — |

## Critical Implementation Details

- **Component contract** (`TempoMeter`): props `output`, `outputs` (what this mode offers), `onOutput`, `locked?`, `tempo: LiveTempo | null` (`null` = nothing playing yet: show only the choice), `targetBpm: number | null`, `group?`. `LiveTempo = { status: 'opening' | 'listening' | MicErrorKind; bpm: number | null }`. With `output === 'speaker'` no number and a note naming the fix, which mentions "turn the backing off" only when `outputs` contains `off`. The number is not a live region (changes every second); the neutral/error message is `role="status"`.
- **Lifecycle rule for every mode**: the tempo listener runs only while `output !== 'speaker'` and the microphone is open; it never opens or closes the microphone or the context; `stop()` is idempotent and no reading arrives after it. It keeps no audio.
- **Interface** follows `context/foundation/design-system.md`: reuse `.poster-panel` and the Graj radiogroup look (selected = yellow with `border-poster-highlight`), tokens from `src/design/poster.css`, Polish copy in `src/tempo/copy.ts` with no jargon and no judgement (both tempos only named), 44 px minimum targets, check at 390 px and narrower.

## Phase 1: Tempo tracker, listener and types

### Overview
Bring the pure tracker, the worklet listener and the shared types from the draft into `src/tempo/` and prove them with tests.

### Required changes
#### 1. Tracker
- **File**: `src/tempo/tracker.ts`, `src/tempo/tracker.test.ts`
- **Goal**: Take the draft tracker as the starting point (`git show origin/claude/project-thread-ahifyt:src/tempo/tracker.ts`); keep the spike's method and constants. Add tests on synthetic takes generated in the test (plucked decaying tones, not audio files).
- **Contract**: `createTempoTracker(sampleRate, referenceBpm|null)` returns `push(samples) -> number | null | undefined` (`undefined`: no reading due; `null`: not sure) and `setReference(bpm|null)`. First reading not before about 4.8 s of sound, then one per second; a reading is hidden (`null`) below confidence 0.15; median of the last three estimates. Pure: no Web Audio, no clock.

#### 2. Listener and types
- **File**: `src/tempo/listener.ts`, `src/tempo/listener.test.ts`, `src/tempo/types.ts`
- **Goal**: Take the draft `listenForTempo` (taps the given mic `source` with the recorder worklet via a zero-gain node) and `BackingOutput`, `LiveTempo`, `NO_TEMPO`; test with fake context, worklet and node.
- **Contract**: `listenForTempo({ctx, source, referenceBpm, onTempo, onFailed, loadWorklet?, createNode?}) -> { setReference(bpm|null), stop() }`. Worklet load failure calls `onFailed` once (unless stopped); `stop()` posts `{type:'stop'}`, disconnects only its own nodes, is idempotent, and no `onTempo` follows it. A stop before the worklet finished loading creates no node.

### Success criteria
#### Automated
- A steady 90 BPM take played for 10 s with the set tempo 100 gives a reading within 4% of 90 (tracker test)
- Silence and irregularly spaced note starts give no reading, and the first reading comes after about 5 s and then about once a second (tracker test)
- A changed reference tempo restarts smoothing, and half or double of the set tempo is never returned while a reference is set (tracker test)
- The listener stops cleanly: no reading after stop, idempotent stop, no node created when stopped before load (listener test)
- A worklet that fails to load calls the failure handler (listener test)
- pnpm typecheck and pnpm lint pass
#### Manual
- None for this phase.

## Phase 2: Shared TempoMeter component

### Overview
The one component, its Polish copy and styling, and a line in the design document.

### Required changes
#### 1. Component, copy and index
- **File**: `src/tempo/TempoMeter.tsx`, `src/tempo/copy.ts`, `src/tempo/index.ts`, `src/tempo/TempoMeter.test.tsx`
- **Goal**: Take the draft component and copy as the base. Fix what the design standard asks: wording without pressure ("Twoje tempo" next to "Ustawione: N BPM"), speaker note that names the fix, group note for Razem, neutral message for silence/irregular playing (`Graj, a złapię tempo.`), the usual `MIC_MESSAGES` when the microphone was refused. Export `TempoMeter`, `listenForTempo`, `NO_TEMPO`, types.
- **Contract**: see Critical Implementation Details. `output` change calls `onOutput`; `locked` disables the choice; `tempo === null` shows only the choice.

#### 2. Styles and design document
- **File**: `src/design/poster.css`, `context/foundation/design-system.md`
- **Goal**: Add `.tempo-meter*` rules on the existing tokens (reuse the Graj radiogroup look; hard 2 px borders, no new colours); add the component to the "Komponenty w Grajku" table.
- **Contract**: classes `tempo-meter`, `tempo-meter-reading`, `tempo-meter-target`, `tempo-meter-outputs`.

### Success criteria
#### Automated
- Speaker shows no number and says what to change, with "turn the backing off" only when `off` is offered (component test)
- Headphones or off shows the played tempo next to the set tempo, and a neutral message instead of a number when the tempo is not clear (component test)
- A refused microphone shows the usual microphone explanation (component test)
- The choice calls the handler, and a locked choice cannot be changed (component test)
- pnpm test, pnpm typecheck and pnpm lint pass
#### Manual
- The component looks right at 390 px and on a narrower screen: contrast, visible focus, polish texts (design-system check; result goes into the PR description)

## Phase 3: Graj session — mute, relearn the room, tempo

### Overview
The Graj session gets the output choice, a muting backing and the tempo listener; the minutes counter can be told to learn the room again.

### Required changes
#### 1. Backing engine mute
- **File**: `src/graj/audio/engine.ts`, `src/graj/audio/engine.test.ts`, `src/graj/audio/voices.ts`
- **Goal**: `setMuted(bool)` ramps the master gain to 0 or back to `MASTER_GAIN` in about 40 ms; chords and the clock keep running; a mute requested before `start()` starts silent; update the level-discipline header comments.
- **Contract**: `BackingEngine.setMuted(muted: boolean): void`; no effect after `stop()`.

#### 2. Played-minutes room relearn
- **File**: `src/played-minutes/heard.ts`, `counter.ts`, `listener.ts` and their tests
- **Goal**: `relearnRoom()` on gate, counter and `Listening` makes the next frame the room again, keeping the time counted so far; `ListenerDeps.onMic(source)` hands the open mic source to another listener on the same context.
- **Contract**: `HeardGate.relearnRoom()`, `PlayedCounter.relearnRoom()`, `Listening.relearnRoom()`, `ListenerDeps.onMic?: (source: AudioNode) => void`. Existing behaviour is unchanged when they are not used.

#### 3. Graj session
- **File**: `src/graj/session.ts`, `src/graj/session.test.ts`
- **Goal**: State gets `output` (default `speaker`) and `tempo`. `setOutput`: `off` also ends the answer game and mutes; returning to `speaker` unmutes and, after `RELEARN_DELAY_MS` (300 ms), calls `listening.relearnRoom()`. The tempo listener runs on the minutes listener's mic and context while the output is not `speaker`; `setTempo` forwards the new reference; the tempo listener stops with the session; a mic error is mirrored in `tempo.status`. The answer game cannot be turned on while `off`.
- **Contract**: `GrajSession.setOutput(output: BackingOutput)`; `GrajState.output`, `GrajState.tempo`; `GrajDeps.listenForTempo`.

### Success criteria
#### Automated
- Muting the engine ramps the gain to zero and back, keeps the chord clock, and a mute before start begins silent (engine test)
- relearnRoom keeps the counted time and treats the next frame as the room (counter and gate tests)
- Graj played without backing and returned to the speaker: relearnRoom is called after the delay, and not when the session ended in between (session test)
- The tempo listener starts only after the mic is open and the output is not the speaker, follows the set tempo, and stops on speaker, and on end (session test)
- The answer game is off while the backing is off (session test)
- Played minutes and the saved record are unchanged with the tempo listener running (session test)
- pnpm test, pnpm typecheck and pnpm lint pass
#### Manual
- None for this phase.

## Phase 4: Graj screen and e2e

### Overview
Show the component in Graj.

### Required changes
#### 1. Screen
- **File**: `src/graj/GrajScreen.tsx`, `src/graj/GrajScreen.test.tsx`, `e2e/graj.spec.ts`
- **Goal**: Render `TempoMeter` (outputs speaker, headphones, off) under the chord display, driven by `view.output`/`view.tempo` and `settings.bpm`; hide the answer-game button while the backing is off; keep every other control.
- **Contract**: choosing an output calls `session.setOutput`.

### Success criteria
#### Automated
- Graj shows the tempo component; choosing headphones shows the reading next to the set tempo; on the speaker no number is shown (screen test)
- The answer-game button is absent while the backing is off (screen test)
- A refused microphone shows the usual explanation and Graj keeps working (screen test)
- e2e: Graj starts from one tap with the component present and the backing on the speaker (`pnpm exec playwright test e2e/graj.spec.ts`)
- pnpm test, pnpm typecheck and pnpm lint pass
#### Manual
- On a phone with a real instrument and headphones, the reading follows the playing at a steady tempo (needs a device; the thresholds were tuned on synthetic takes)
- Graj looks right at 390 px and narrower (design-system check)

## Phase 5: Dograj session — tempo during a take

### Overview
The take session reads the tempo from the open microphone when the base plays in headphones, without touching the recording.

### Required changes
#### 1. Take session
- **File**: `src/dograj/session.ts`, `src/dograj/session.test.ts`
- **Goal**: `TakeDeps.headphones` (default false) and `TakeDeps.listenForTempo`; `TakeState.tempo`. When `headphones` is true the tempo listener starts when the take starts (count-in) on the already open mic, with the base's set tempo as reference when the base is a backing and no reference when it is someone else's recording; it stops in the one finalize path before the mic.
- **Contract**: `startTake({..., headphones})`; `TakeState.tempo: LiveTempo`. The recorded PCM and the played minutes are identical with and without the tempo listener.

### Success criteria
#### Automated
- With headphones, the tempo listener starts with the set tempo as reference for a backing, and with no reference for a track (session test)
- On the speaker the tempo listener never starts (session test)
- Every end (stop, hidden page, mic failure) stops the tempo listener before the mic (session test)
- The saved take and its played minutes are the same with and without the tempo listener (session test)
- pnpm test, pnpm typecheck and pnpm lint pass
#### Manual
- None for this phase.

## Phase 6: Dograj screen and e2e

### Overview
Show the component in Dograj się.

### Required changes
#### 1. Screen
- **File**: `src/dograj/DograjScreen.tsx`, `src/dograj/DograjScreen.test.tsx`, `src/dograj/DograjTrackScreen.test.tsx`, `e2e/dograj.spec.ts`
- **Goal**: Local `output` state (default speaker), `TempoMeter` with outputs speaker and headphones only, the choice locked while a take runs, `headphones: output === 'headphones'` passed to `start`, reading shown during the take, target tempo only for a backing base.
- **Contract**: the choice is made before recording.

### Success criteria
#### Automated
- Dograj shows the component with only speaker and headphones, locked while recording (screen test)
- Headphones chosen before recording is passed to the session, and the reading shows during the recording (screen test)
- With a track as base, no set tempo is shown next to the reading (screen test)
- e2e: Dograj records as before with the component present (`pnpm exec playwright test e2e/dograj.spec.ts`)
- pnpm test, pnpm typecheck and pnpm lint pass
#### Manual
- On a phone, a take recorded with headphones shows the tempo during the recording and sounds the same as one recorded without the component
- Dograj looks right at 390 px and narrower (design-system check)

## Phase 7: Razem session — microphone on demand

### Overview
Razem's session gets the output choice, mutes its backing on request and opens the microphone only after headphones or no backing is chosen.

### Required changes
#### 1. Together session
- **File**: `src/together/session.ts`, `src/together/session.test.ts`
- **Goal**: State gets `output` (default `speaker`) and `tempo`. `setOutput` (called inside the tap): `off` mutes the engine, anything but `speaker` calls `openMic(ctx)` synchronously on the session's context (no `await` before it) and starts the tempo listener with the room's tempo as reference; `speaker` unmutes and closes the microphone; session end closes the listener and the microphone. A microphone that opens after the microphone was let go is closed at once. Mic refusal sets `tempo.status` and the mode keeps playing. A choice made before the engine exists is applied when it starts. Nothing is saved and nothing goes over the network.
- **Contract**: `TogetherSession.setOutput(output)`; `TogetherState.output`, `TogetherState.tempo`; `TogetherDeps.openMic`, `TogetherDeps.listenForTempo`. The room's style, tempo and key remain locked.

### Success criteria
#### Automated
- With the backing on the speaker `getUserMedia` is never called (session test)
- Choosing headphones or no backing calls `openMic` in the same synchronous step as `setOutput` (session test)
- Returning to the speaker and ending the session close the microphone and the tempo listener, and a late-opening microphone is closed at once (session test)
- Choosing no backing mutes the engine, and a choice made before the engine exists is applied at start (session test)
- A refused microphone sets the error status and playing goes on (session test)
- Razem makes no network request (session test)
- pnpm test, pnpm typecheck and pnpm lint pass
#### Manual
- On an iPhone, opening the microphone during Razem does not change the volume or the timing of the backing in a way the player hears (issue open question; needs a device)

## Phase 8: Razem screen, updated expectations and e2e

### Overview
Show the component in Razem and bring the tests that described "no microphone, no controls" in line with the new behaviour.

### Required changes
#### 1. Screen and copy
- **File**: `src/together/TogetherScreen.tsx`, `src/together/copy.ts`, `src/together/TogetherScreen.test.tsx`
- **Goal**: Render `TempoMeter` (speaker, headphones, off; `group`) in the room view, tempo target = the room's tempo; update the header comment and the `LOCKED_NOTE` so it still says style, tempo and key do not change.
- **Contract**: choosing an output calls `session.setOutput`.

#### 2. e2e
- **File**: `e2e/razem.spec.ts`
- **Goal**: Replace "neither uses the microphone" and "no radio" assertions by: on the speaker no `getUserMedia` call and no network request; the only radios are the output choice; style, tempo and key controls stay absent while playing.
- **Contract**: unchanged shared start in Razem.

### Success criteria
#### Automated
- Razem shows the tempo component for the room's tempo with a group note, and no style, tempo or key control while playing (screen test)
- The three Razem tests that described the mode without a microphone or controls now describe the new expectations and pass (`pnpm test src/together`)
- e2e: two phones open one room, on the speaker neither opens the microphone or uses the network (`pnpm exec playwright test e2e/razem.spec.ts`)
- pnpm test, pnpm typecheck and pnpm lint pass
#### Manual
- With headphones or no backing on one phone in a room of several, the reading shows one tempo for the group (needs devices)
- Razem looks right at 390 px and narrower (design-system check)

## Testing Strategy

Vitest for the tracker (synthetic takes made in the test), listener, session and screens (fakes for contexts, mic, worklet, timers, as the existing session tests do). Playwright only for the specs touched, with the repo's own fake-media setup. Accuracy on real phone recordings and iPhone microphone behaviour in Razem cannot be tested here: they are Manual criteria and `decision-to-verify` guards.

## Performance Notes

The tracker runs about 100 short FFTs per second on the main thread in `push` for the worklet's chunks and an autocorrelation once a second over 8 s of novelty; this is the spike's measured cost. If a device test shows jank, moving the tracker into the worklet is the follow-up (not in this change).

## References

- Issue text: `change.md`; reference draft `origin/claude/project-thread-ahifyt` (6e69c81); PR #79 base (`openMic`, `src/spike-nuty/audio/mic.ts`).
- `context/foundation/design-system.md`; `context/discovery/decisions/0006-playing-together-not-live-over-internet.md`.
- `src/graj/session.ts`, `src/dograj/session.ts`, `src/together/session.ts`, `src/played-minutes/listener.ts`, `public/recorder-worklet.js`.

## Progress

### Phase 1: Tempo tracker, listener and types
#### Automated
- [x] 1.1 A steady 90 BPM take played for 10 s with the set tempo 100 gives a reading within 4% of 90 (tracker test) — 385d8e0
- [x] 1.2 Silence and irregularly spaced note starts give no reading, and the first reading comes after about 5 s and then about once a second (tracker test) — 385d8e0
- [x] 1.3 A changed reference tempo restarts smoothing, and half or double of the set tempo is never returned while a reference is set (tracker test) — 385d8e0
- [x] 1.4 The listener stops cleanly: no reading after stop, idempotent stop, no node created when stopped before load (listener test) — 385d8e0
- [x] 1.5 A worklet that fails to load calls the failure handler (listener test) — 385d8e0
- [x] 1.6 pnpm typecheck and pnpm lint pass — 385d8e0
#### Manual

### Phase 2: Shared TempoMeter component
#### Automated
- [x] 2.1 Speaker shows no number and says what to change, with "turn the backing off" only when `off` is offered (component test) — 9219eb5
- [x] 2.2 Headphones or off shows the played tempo next to the set tempo, and a neutral message instead of a number when the tempo is not clear (component test) — 9219eb5
- [x] 2.3 A refused microphone shows the usual microphone explanation (component test) — 9219eb5
- [x] 2.4 The choice calls the handler, and a locked choice cannot be changed (component test) — 9219eb5
- [x] 2.5 pnpm test, pnpm typecheck and pnpm lint pass — 9219eb5
#### Manual
- [ ] 2.6 The component looks right at 390 px and on a narrower screen: contrast, visible focus, polish texts (design-system check; result goes into the PR description)

### Phase 3: Graj session — mute, relearn the room, tempo
#### Automated
- [x] 3.1 Muting the engine ramps the gain to zero and back, keeps the chord clock, and a mute before start begins silent (engine test) — c9a30da
- [x] 3.2 relearnRoom keeps the counted time and treats the next frame as the room (counter and gate tests) — c9a30da
- [x] 3.3 Graj played without backing and returned to the speaker: relearnRoom is called after the delay, and not when the session ended in between (session test) — c9a30da
- [x] 3.4 The tempo listener starts only after the mic is open and the output is not the speaker, follows the set tempo, and stops on speaker, and on end (session test) — c9a30da
- [x] 3.5 The answer game is off while the backing is off (session test) — c9a30da
- [x] 3.6 Played minutes and the saved record are unchanged with the tempo listener running (session test) — c9a30da
- [x] 3.7 pnpm test, pnpm typecheck and pnpm lint pass — c9a30da
#### Manual

### Phase 4: Graj screen and e2e
#### Automated
- [x] 4.1 Graj shows the tempo component; choosing headphones shows the reading next to the set tempo; on the speaker no number is shown (screen test) — 903a4dd
- [x] 4.2 The answer-game button is absent while the backing is off (screen test) — 903a4dd
- [x] 4.3 A refused microphone shows the usual explanation and Graj keeps working (screen test) — 903a4dd
- [x] 4.4 e2e: Graj starts from one tap with the component present and the backing on the speaker (`pnpm exec playwright test e2e/graj.spec.ts`) — 903a4dd
- [x] 4.5 pnpm test, pnpm typecheck and pnpm lint pass — 903a4dd
#### Manual
- [ ] 4.6 On a phone with a real instrument and headphones, the reading follows the playing at a steady tempo (needs a device; the thresholds were tuned on synthetic takes)
- [ ] 4.7 Graj looks right at 390 px and narrower (design-system check)

### Phase 5: Dograj session — tempo during a take
#### Automated
- [x] 5.1 With headphones, the tempo listener starts with the set tempo as reference for a backing, and with no reference for a track (session test) — 6a4193e
- [x] 5.2 On the speaker the tempo listener never starts (session test) — 6a4193e
- [x] 5.3 Every end (stop, hidden page, mic failure) stops the tempo listener before the mic (session test) — 6a4193e
- [x] 5.4 The saved take and its played minutes are the same with and without the tempo listener (session test) — 6a4193e
- [x] 5.5 pnpm test, pnpm typecheck and pnpm lint pass — 6a4193e
#### Manual

### Phase 6: Dograj screen and e2e
#### Automated
- [x] 6.1 Dograj shows the component with only speaker and headphones, locked while recording (screen test) — d8fb2f7
- [x] 6.2 Headphones chosen before recording is passed to the session, and the reading shows during the recording (screen test) — d8fb2f7
- [x] 6.3 With a track as base, no set tempo is shown next to the reading (screen test) — d8fb2f7
- [ ] 6.4 e2e: Dograj records as before with the component present (`pnpm exec playwright test e2e/dograj.spec.ts`)
- [x] 6.5 pnpm test, pnpm typecheck and pnpm lint pass — d8fb2f7
#### Manual
- [ ] 6.6 On a phone, a take recorded with headphones shows the tempo during the recording and sounds the same as one recorded without the component
- [ ] 6.7 Dograj looks right at 390 px and narrower (design-system check)

### Phase 7: Razem session — microphone on demand
#### Automated
- [x] 7.1 With the backing on the speaker `getUserMedia` is never called (session test) — e900b22
- [x] 7.2 Choosing headphones or no backing calls `openMic` in the same synchronous step as `setOutput` (session test) — e900b22
- [x] 7.3 Returning to the speaker and ending the session close the microphone and the tempo listener, and a late-opening microphone is closed at once (session test) — e900b22
- [x] 7.4 Choosing no backing mutes the engine, and a choice made before the engine exists is applied at start (session test) — e900b22
- [x] 7.5 A refused microphone sets the error status and playing goes on (session test) — e900b22
- [x] 7.6 Razem makes no network request (session test) — e900b22
- [x] 7.7 pnpm test, pnpm typecheck and pnpm lint pass — e900b22
#### Manual
- [ ] 7.8 On an iPhone, opening the microphone during Razem does not change the volume or the timing of the backing in a way the player hears (issue open question; needs a device)

### Phase 8: Razem screen, updated expectations and e2e
#### Automated
- [x] 8.1 Razem shows the tempo component for the room's tempo with a group note, and no style, tempo or key control while playing (screen test) — 704413f
- [x] 8.2 The three Razem tests that described the mode without a microphone or controls now describe the new expectations and pass (`pnpm test src/together`) — 704413f
- [ ] 8.3 e2e: two phones open one room, on the speaker neither opens the microphone or uses the network (`pnpm exec playwright test e2e/razem.spec.ts`)
- [x] 8.4 pnpm test, pnpm typecheck and pnpm lint pass — 704413f
#### Manual
- [ ] 8.5 With headphones or no backing on one phone in a room of several, the reading shows one tempo for the group (needs devices)
- [ ] 8.6 Razem looks right at 390 px and narrower (design-system check)
