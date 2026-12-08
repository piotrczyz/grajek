# Dograj się do podkładu — Implementation Plan

## Overview
Turns on the second start-screen entry, Dograj się: a player picks their instrument and the backing settings, records their own track while the backing plays, and listens to the whole (backing + their track). Takes stay on the phone (IndexedDB), and the minutes played during a take count like Graj minutes. The recording and mix model is built around an abstract base track, so that S-07 can drop in a track recorded by someone else without reworking the model.

## Current State Analysis
- The start screen lists Dograj się with `route: null`, so it shows as disabled with "wkrótce" (`src/start/entries.ts:14`). Routes are `start | graj | dziennik` (`src/start/route.ts:4-17`). The shell renders Graj or the start screen (`src/start/StartShell.tsx:46-53`). Tests assert that Dograj is disabled (`src/start/StartShell.test.tsx:38-44`, `e2e/graj.spec.ts:91`).
- The backing is synthesized from a pure, deterministic sequencer (`src/graj/music/sequencer.ts:188` `createSequencer`, `next()` returns a step's events, its `stepBeats` and its settings) played by oscillator voices (`src/graj/audio/voices.ts:169` `playEvent`, `:37` `createBackingOutput`). `BackingContext` (`voices.ts:10-21`) is a Pick of AudioContext that an `OfflineAudioContext` also satisfies. The live engine (`src/graj/audio/engine.ts`) has a lag-skip (`MAX_LAG_S`, `engine.ts:21-22`), so an offline re-render cannot be guaranteed to match what was heard live.
- One piece (4 bars of 4/4, `src/graj/repertoire/pieces.ts`) and three styles at 80-110 BPM (`styles.ts`). One pass lasts about 9-12 s.
- The microphone opens through `openMic` with echo cancellation, noise suppression and AGC off (`src/spike-nuty/audio/mic.ts:44-60`). Each call is its own `getUserMedia` (`mic.ts:50`).
- Played minutes: the counter is pure over frames `{timeMs, hz, clarity, levelDb}` (`src/played-minutes/counter.ts`, `heard.ts`). The gate takes the first frames as the room. The live listener polls every 20 ms with a 2048-sample window and pitchy (`listener.ts:17-19, 151-162`), then closes its own context on finalize (`listener.ts:184`). Sessions are saved in `playSessions` with the optional `withBacking` and `instrument` fields (`playSessionStore.ts:13-27`). Graj saves them with both set (`src/graj/session.ts:186`).
- Storage migrations are append-only and additive. v6 is the latest (`src/storage/migrations.ts:51-57`). A rolled-back build opens a newer database without upgrading it (`migrations.ts:11-13`, `db.ts` VersionError path). The Workbox precache covers `**/*.js` (`vite.config.ts:55`), so a JS worklet asset works offline.
- The Graj screen has a local `Stepper` (`src/graj/GrajScreen.tsx:52-87`) and the instrument ordering lives in `src/graj/instruments.ts`. Dograj needs both. `useUnsavedWork` guards updates while work is in progress (`src/pwa/index.ts:1`).
- No `MediaRecorder`, `AudioWorklet` or `OfflineAudioContext` exists in `src/` yet.

## Desired End State
- On the start screen, Dograj się is enabled. Only Razem still shows "wkrótce".
- `#dograj` opens Dograj, and reload and Back keep working. Step 1 is choosing the instrument, the same as in Graj. The next view shows the style, tempo and key steppers, a one-line tip that wired headphones record only your instrument, a "Nagrywaj" button, and the player's saved takes, newest first.
- "Nagrywaj" opens the microphone, prepares the backing, plays a one-bar count-in and records while the backing plays. A timer shows how long the recording has run, and "Skończ" stops it. Recording also stops by itself at the end of the backing.
- After a take: "Odsłuchaj całość" plays the backing and the player's track together, aligned. "Nagraj jeszcze raz" goes back to the setup. The take is saved automatically on the phone. If the save fails, the player is told and can still listen until they leave.
- Saved takes can be played as a whole or deleted (inline confirmation), and they survive a reload.
- The minutes played during a take are saved as a played-minutes session and show on the practice log card.
- If the microphone is refused or missing, no recording starts, and the reason is explained in the same words as in Graj.
- The practice log, Graj and every existing e2e spec behave as before.

### Key discoveries
- The sequencer is deterministic and the voices accept any `BackingContext` (`sequencer.ts:188`, `voices.ts:10`). The backing for a take can therefore be rendered offline from its settings, during recording and again for every later playback.
- `openMic` always opens a new stream (`mic.ts:50`). Running the F-01 listener in parallel would open a second stream, and on iOS a second stream can mute the first.
- The counter needs only frames (`counter.ts:21-26`), so it can run over a recorded buffer with the same gate.
- Adding a store is the house-sanctioned, rollback-safe schema change (`migrations.ts:11-13`).

## What we're NOT doing
- Loading, importing or sharing someone else's track, and exporting your own track: that is S-07. The model only leaves room for it.
- Several of your own layers on one take (overdubbing onto your own overdub), a mix balance control, a manual latency nudge, trimming and effects.
- Changing style, tempo or key during a recording.
- A live "Słyszę, że grasz" indicator while recording.
- Retuning the heard gate, transposition per instrument, note hints, snapshots.
- Sending any recording off the device, accounts, a server.
- Compressing the audio (MP3, Opus): takes are stored as 16-bit PCM.

## Implementation Approach
**The base track is a buffer.** A take is laid out on one timeline: a *base* `AudioBuffer` that starts at 0 s, plus one *layer*, the player's recording, with an alignment offset. In S-06 the base comes from the backing: the chosen settings are rendered with an `OfflineAudioContext` at the recording context's sample rate. The render uses the same sequencer and voices as Graj and contains a one-bar count-in plus whole passes of the piece covering at least 90 s. S-07 decodes a foreign track into the same base slot, and recorder, mixer and store stay the same.

Two alternatives were rejected:
- Playing the live engine and re-rendering it afterwards. The live engine's lag-skip can make the re-render differ from what the player heard.
- Recording the mixed output as one file. A baked mix leaves no separate layer to align, or to overdub later.

**Capture and alignment.** An AudioWorklet copies raw PCM from the mic source on the same context that plays the base buffer. The worklet's first frame and the base's `start(t)` are both on that context's clock, so their offset is exact. Each layer stores an `alignMs` latency compensation: output latency (`outputLatency`, else `baseLatency`) plus the input latency of the mic track, with a fixed fallback when the browser reports neither. A later slice can correct `alignMs` per take.

Rejected for capture: `MediaRecorder` (its start offset against the audio clock is unknown and the codec differs between iOS and Android) and `ScriptProcessorNode` (deprecated).

**Storage.** Migration v7 adds two stores:
- `takes`: metadata, keyPath `id`, index `byCreated`.
- `takeAudio`: out-of-line key = take id, value = an `ArrayBuffer` of 16-bit mono PCM.

Listing takes therefore never loads audio. The backing itself is never stored: it is re-rendered from the take's settings. Both stores are written in one transaction.

**Minutes.** When a take ends, the F-01 counter runs over the recorded PCM. It uses the same 20 ms hop, 2048 window and pitchy as the live listener, from the first sample, so the count-in bleed becomes the room floor, as in Graj. The pass is chunked so the UI stays responsive. A positive result is saved as a `PlaySession` with `withBacking: true` and `instrument`. This keeps one microphone stream.

**Code layout.** The code lives in a new `src/dograj/` module:
- the pure model and PCM codec,
- render, recorder and mixer audio glue with injected dependencies (the same pattern as `src/graj/`),
- the take store,
- the session controller,
- the screen.

`Stepper` moves to its own file in `src/graj/` and both screens use it.

## Increments
| # | Name | Phases | Depends on | User-visible | Status | PR |
|---|---|---|---|---|---|---|
| 1 | Dograj się: record to the backing and listen | 1-4 | — | yes | in-progress | — |

## Critical Implementation Details
- **iOS gesture:** the recording `AudioContext` is created and resumed synchronously inside the "Nagrywaj" tap, and `openMic` is called before the first await, as in `src/graj/session.ts`. Every other step (offline render, worklet `addModule`) awaits after that. Playing an old take creates its own context inside the "Odsłuchaj" tap.
- **Worklet:** plain JS loaded by URL and shipped as a precached asset. It posts PCM in chunks (no single growing array on the audio thread) and connects through a zero-gain node to the destination so Safari pulls it. The recorder trims or pads the layer so that sample 0 of the layer is base time 0 before `alignMs` is applied.
- **One end path:** Stop, the base track ending, the page being hidden or closed, and unmount all finalize once, in the same order:
  1. Stop the worklet and the mic.
  2. Stop the base.
  3. Build the layer.
  4. Count minutes and save the PlaySession.
  5. Save the take.

  The PlaySession is saved even if the audio write fails. A take shorter than the count-in is discarded with a message, and no take is stored for it.
- **Quota:** a `QuotaExceededError` (or any write failure) keeps the take in memory for listening and shows a plain message. Nothing else breaks. `requestPersistentStorage` is already requested at startup (`src/main.tsx:5`).
- **Length:** the count-in is one bar of hat clicks, followed by `ceil(90 s / pass)` whole passes. The constants live in one place in `src/dograj/`.

## Phase 1: Take model, backing render and take store
### Overview
The pure and storage foundation: the take model, the PCM codec, offline rendering of a backing base, the IndexedDB stores and the offline minutes count.

### Required changes
#### 1. Take model
- **File**: `src/dograj/take.ts`
- **Goal**: the shared shape of a take that S-07 extends.
- **Contract**: `Take { id, createdAt, day, instrument, base: TakeBase, durationMs, sampleRate, alignMs }`. `TakeBase = { kind: 'backing'; pieceId; styleId; bpm; key }`, a tagged union S-07 extends with `kind: 'track'`. Helpers for the take length: count-in bar plus whole passes covering at least 90 s, from piece and tempo.

#### 2. PCM codec
- **File**: `src/dograj/pcm.ts`
- **Goal**: compact on-device audio.
- **Contract**: Float32 chunks ↔ 16-bit mono PCM `ArrayBuffer` (clamped). Round trip within 1/32767.

#### 3. Offline backing render
- **File**: `src/dograj/render.ts`
- **Goal**: render the backing for a take, deterministically, into an `AudioBuffer`, reusing `createSequencer`, `createBackingOutput` and `playEvent`.
- **Contract**: `renderBacking(base, { sampleRate, createOfflineContext }) → Promise<{ buffer, countInMs }>`. Settings are fixed for the whole render. The count-in bar comes first.

#### 4. Migration v7 and take store
- **File**: `src/storage/migrations.ts`, `src/dograj/takeStore.ts`
- **Goal**: keep takes on the phone. Listing takes never loads audio.
- **Contract**:
  - Append v7, creating `takes` (keyPath `id`, index `byCreated`) and `takeAudio` (out-of-line keys). Additive only.
  - `TakeStore.save(take, pcm)` writes both stores in one transaction and rejects on invalid input or quota.
  - `list()` returns the newest first.
  - `loadAudio(id)` returns the PCM.
  - `remove(id)` deletes from both stores.

#### 5. Minutes from a recording
- **File**: `src/played-minutes/countRecording.ts`, `src/played-minutes/index.ts`
- **Goal**: count played time over recorded samples with the unchanged F-01 counter and gate.
- **Contract**: `countPlayedMs(samples, sampleRate, { yieldEvery? }) → Promise<number>`. It uses the same frame hop (20 ms), window (2048), detector and level formula as `listener.ts`. It is chunked with yields to the event loop and exported from the module index.

### Success criteria
#### Automated
- Unit tests for take length, the PCM round trip, the render (a fake offline context gets the count-in plus the expected number of steps at the right times) and the take store (save/list/load/remove, one transaction, newest first, a failed audio write leaves no metadata row) pass: `pnpm test src/dograj src/storage`
- The `countPlayedMs` tests pass: silence → 0, a steady tone after a quiet lead-in → close to the tone length, and the same result as feeding the same frames to `createPlayedCounter`: `pnpm test src/played-minutes`
- The storage tests show v7 upgrades a v6 database while keeping existing rows, and a v6 build still opens a v7 database: `pnpm test src/storage`
- `pnpm typecheck && pnpm lint` pass
#### Manual
- none

## Phase 2: Recorder and mixer
### Overview
Thin Web Audio glue: record a layer over a base buffer on one clock, and play base and layers together.

### Required changes
#### 1. Recorder worklet
- **File**: `public/recorder-worklet.js`
- **Goal**: copy mic PCM off the audio thread in chunks, along with the frame time of the first chunk.
- **Contract**: an AudioWorklet processor `grajek-recorder`. Port messages carry `{ startFrame, samples: Float32Array }` chunks. A `stop` message ends the capture.

#### 2. Recorder controller
- **File**: `src/dograj/audio/recorder.ts`
- **Goal**: play a base buffer and record the mic over it, aligned to base time 0.
- **Contract**: `recordOver({ ctx, mic, base, deps }) → Recording`:
  - `start()` schedules the base at `t0` and starts the capture.
  - `stop()` and the base ending both resolve `finished: Promise<{ samples: Float32Array, durationMs, alignMs }>` once.
  - `alignMs` comes from the reported output and input latencies, else a fallback constant.
  - Context, worklet node and timers are injected for tests.
  - The base is any `AudioBuffer`, which is the S-07 seam.

#### 3. Mixer
- **File**: `src/dograj/audio/mixer.ts`
- **Goal**: listen to the whole.
- **Contract**: `playMix(ctx, base, layers: { buffer, alignMs, gain }[]) → { stop(), ended: Promise<void> }`. The base starts at `t0` and each layer starts at `t0 - alignMs`, clipped at 0. Stop is idempotent.

#### 4. Test fakes
- **File**: `src/dograj/audio/fakeAudio.ts`
- **Goal**: a fake context with buffer sources, a worklet node, offline rendering and latency fields, following `src/graj/audio/fakeContext.ts`.
- **Contract**: test-only.

### Success criteria
#### Automated
- Recorder tests pass: the base starts at `t0` and the capture before it; chunks are joined and trimmed so sample 0 = base time 0; `alignMs` comes from `outputLatency`, then `baseLatency`, then input latency, then the fallback; stop and base-end finish exactly once: `pnpm test src/dograj/audio`
- Mixer tests pass: start times use `alignMs`, stop is idempotent, and `ended` resolves when the longest source ends: `pnpm test src/dograj/audio`
- `pnpm build` emits the worklet into `dist/`, and the generated service worker precache lists it: `pnpm build && grep -q recorder-worklet dist/sw.js`
- `pnpm typecheck && pnpm lint` pass
#### Manual
- On a real Android phone and on an iPhone, a take recorded through the speaker sounds in time with the backing on playback (alignment, T1).

## Phase 3: Dograj session and screen
### Overview
The controller that ties mic, render, recorder, minutes and store together, and the screen the player sees.

### Required changes
#### 1. Shared stepper
- **File**: `src/graj/Stepper.tsx`, `src/graj/GrajScreen.tsx`
- **Goal**: one stepper for both screens.
- **Contract**: `Stepper` moves out of `GrajScreen.tsx:52-87` unchanged (same props and roles). `GrajScreen` imports it. Graj tests stay green unchanged.

#### 2. Session controller
- **File**: `src/dograj/session.ts`
- **Goal**: one recording run with a single end path.
- **Contract**: `startTake({ instrument, base, deps }) → TakeSession`, called synchronously inside the tap (it creates and resumes the context and calls `openMic` before awaiting).
  - State phases: `preparing → count-in → recording → finishing → done` (or `mic-failed`), plus the elapsed time, `result` (`saved` | `save-failed` | `too-short`) and the take (with its PCM for immediate listening).
  - All ends funnel into one finalize: stop, base end, page hidden or closed, unmount.
  - `countPlayedMs` → `PlaySession { withBacking: true, instrument }` is saved when positive, independently of the take save.
  - Dependencies (context, mic, render, recorder, stores, clock, ids, page-hidden) are injected.

#### 3. Copy
- **File**: `src/dograj/copy.ts`
- **Goal**: the Polish texts in one place.
- **Contract**: title, "Nagrywaj", "Skończ", "Odsłuchaj całość", "Nagraj jeszcze raz", the headphones tip, preparing and count-in texts, "Twoje nagrania", "Usuń" / "Tak, usuń" / "Zostaw", the save-failed, too-short and empty-list texts. Mic messages are reused from `played-minutes` (as `src/graj/copy.ts` does).

#### 4. Screen
- **File**: `src/dograj/DograjScreen.tsx`
- **Goal**: choose instrument, set up, record, listen, manage takes.
- **Contract**:
  - Props: `onBack`, injectable `profileStore`, `takeStore`, `playSessionStore`, `start`, `play`.
  - Instrument buttons come from `orderInstruments`. Style, tempo and key use `Stepper` and the same limits as Graj.
  - Controls are disabled while recording, and `useUnsavedWork` is held while recording or finishing.
  - The takes list shows date, style, tempo, instrument and length, with play/stop and delete with confirmation.
  - Leaving the screen ends a running take and stops playback.
  - Nothing on the screen judges or scores the playing.

### Success criteria
#### Automated
- Session tests pass: the context and mic are requested before the first await; the phases come in order; every end path finalizes once; minutes are saved when positive and skipped when 0; the PlaySession is saved even when the take save fails; a take shorter than the count-in gives `too-short` and no stored take; mic denied → `mic-failed` with the reason: `pnpm test src/dograj`
- Screen tests pass: the instrument → setup flow; controls are locked while recording; after a take, "Odsłuchaj całość" and "Nagraj jeszcze raz" appear; the saved list renders newest first; delete asks for confirmation and removes the take; the save-failed message still allows listening: `pnpm test src/dograj`
- Graj screen tests pass unchanged after the `Stepper` move: `pnpm test src/graj`
- `pnpm typecheck && pnpm lint` pass
#### Manual
- On a phone, the screen is readable at arm's length and the buttons are easy to hit while holding an instrument.

## Phase 4: Start entry, routing and end-to-end checks
### Overview
Turn the entry on and prove the whole flow in a real browser.

### Required changes
#### 1. Route and entry
- **File**: `src/start/route.ts`, `src/start/route.test.ts`, `src/start/entries.ts`, `src/start/StartShell.tsx`, `src/start/StartShell.test.tsx`
- **Goal**: Dograj się opens `#dograj`.
- **Contract**: `Route` gains `'dograj'`. The entry gets `route: 'dograj'` and keeps its hint. The shell renders `DograjScreen` with `onBack` to the start screen. The shell test expects only Razem disabled and one "wkrótce", and opens and leaves Dograj the same way it does Graj.

#### 2. E2E
- **File**: `e2e/dograj.spec.ts`, `e2e/graj.spec.ts`
- **Goal**: prove recording, listening, persistence and minutes with the fake-mic WAV, the same technique as `e2e/graj.spec.ts`.
- **Contract**: `dograj.spec.ts` covers:
  - start screen → Dograj się → instrument → Nagrywaj;
  - recording runs (timer moves) → Skończ;
  - Odsłuchaj całość plays (an AudioContext is running with sources);
  - the take is listed and survives a reload;
  - delete removes it;
  - the practice log's played-minutes card shows minutes after the take.

  In `graj.spec.ts`, only the Dograj-disabled assertion (`:91`) changes, to enabled.

#### 3. README
- **File**: `README.md`
- **Goal**: describe Dograj się in the module overview, next to Graj (`README.md:8-19`).
- **Contract**: one or two lines, including that takes stay on the phone.

### Success criteria
#### Automated
- Unit tests for routing and the shell pass: `pnpm test src/start`
- The whole unit suite passes: `pnpm test`
- `pnpm lint && pnpm typecheck && pnpm build` pass
- The full Playwright suite passes, including the new `e2e/dograj.spec.ts`: `pnpm test:e2e`
#### Manual
- On an iPhone and an Android phone (installed PWA): record a take with an instrument, listen to the whole, reload, play it again; the minutes appear in the practice log.
- With wired headphones, the playback contains only the instrument over the backing. Through the speaker, the backing bleed is audible but in time (T1).

## Testing Strategy
- Vitest/jsdom unit tests with injected fakes for everything that touches Web Audio, the microphone or the clock, as in `src/graj/` and `src/played-minutes/`. Store and migration tests use `fake-indexeddb`.
- Playwright (`mobile-chromium`) with the fake microphone WAV for the end-to-end flow: recording, playback, persistence across a reload, minutes on the log.
- Real-device checks (latency alignment, speaker bleed, iOS behaviour) stay Manual and feed test T1/F3.

## Performance Notes
- The offline render of about 90 s and the minutes pass (about 4,500 detector calls) run after the tap. The render happens before the count-in, behind a "Przygotowuję podkład…" state. The minutes pass is chunked with yields. If either is too slow on a low-end phone, render per pass and loop the buffer.
- Storage is about 96 KB/s at 48 kHz, so about 9 MB per full take. There is no cap on the number of takes beyond the browser quota. A quota failure is handled.

## Migration Notes
- v7 only adds two object stores (`takes`, `takeAudio`). No existing store, index or row changes. Rollback: a v6 build opens the v7 database at its current version without upgrading and ignores the new stores (`src/storage/db.ts` VersionError path, `migrations.ts:11-13`). Takes stay on the device untouched until the newer build returns.

## References
- Roadmap slice S-06 and S-07 (`context/foundation/roadmap.md`); PRD v2 FR-004, US-03 (`context/prd/prd-v2.md:86-89, 162`); ADR 0006 (`context/discovery/decisions/0006-playing-together-not-live-over-internet.md`)
- S-01 record: `context/archive/2026-12-07-graj-z-podkladem/` (session pattern, two-context and backing-level decisions)
- Key files: `src/graj/music/sequencer.ts`, `src/graj/audio/voices.ts`, `src/graj/session.ts`, `src/played-minutes/listener.ts`, `src/played-minutes/counter.ts`, `src/spike-nuty/audio/mic.ts`, `src/storage/migrations.ts`, `src/start/`

## Progress

### Phase 1: Take model, backing render and take store
#### Automated
- [x] 1.1 Unit tests for take length, the PCM round trip, the render (a fake offline context gets the count-in plus the expected number of steps at the right times) and the take store (save/list/load/remove, one transaction, newest first, a failed audio write leaves no metadata row) pass: `pnpm test src/dograj src/storage` — bc1df25
- [x] 1.2 The `countPlayedMs` tests pass: silence → 0, a steady tone after a quiet lead-in → close to the tone length, and the same result as feeding the same frames to `createPlayedCounter`: `pnpm test src/played-minutes` — bc1df25
- [x] 1.3 The storage tests show v7 upgrades a v6 database while keeping existing rows, and a v6 build still opens a v7 database: `pnpm test src/storage` — bc1df25
- [x] 1.4 `pnpm typecheck && pnpm lint` pass — bc1df25
#### Manual

### Phase 2: Recorder and mixer
#### Automated
- [x] 2.1 Recorder tests pass: the base starts at `t0` and the capture before it; chunks are joined and trimmed so sample 0 = base time 0; `alignMs` comes from `outputLatency`, then `baseLatency`, then input latency, then the fallback; stop and base-end finish exactly once: `pnpm test src/dograj/audio` — aea9281
- [x] 2.2 Mixer tests pass: start times use `alignMs`, stop is idempotent, and `ended` resolves when the longest source ends: `pnpm test src/dograj/audio` — aea9281
- [x] 2.3 `pnpm build` emits the worklet into `dist/`, and the generated service worker precache lists it: `pnpm build && grep -q recorder-worklet dist/sw.js` — aea9281
- [x] 2.4 `pnpm typecheck && pnpm lint` pass — aea9281
#### Manual
- [ ] 2.5 On a real Android phone and on an iPhone, a take recorded through the speaker sounds in time with the backing on playback (alignment, T1).

### Phase 3: Dograj session and screen
#### Automated
- [x] 3.1 Session tests pass: the context and mic are requested before the first await; the phases come in order; every end path finalizes once; minutes are saved when positive and skipped when 0; the PlaySession is saved even when the take save fails; a take shorter than the count-in gives `too-short` and no stored take; mic denied → `mic-failed` with the reason: `pnpm test src/dograj` — 2f6e41e
- [x] 3.2 Screen tests pass: the instrument → setup flow; controls are locked while recording; after a take, "Odsłuchaj całość" and "Nagraj jeszcze raz" appear; the saved list renders newest first; delete asks for confirmation and removes the take; the save-failed message still allows listening: `pnpm test src/dograj` — 2f6e41e
- [x] 3.3 Graj screen tests pass unchanged after the `Stepper` move: `pnpm test src/graj` — 2f6e41e
- [x] 3.4 `pnpm typecheck && pnpm lint` pass — 2f6e41e
#### Manual
- [ ] 3.5 On a phone, the screen is readable at arm's length and the buttons are easy to hit while holding an instrument.

### Phase 4: Start entry, routing and end-to-end checks
#### Automated
- [x] 4.1 Unit tests for routing and the shell pass: `pnpm test src/start` — 5188a66
- [x] 4.2 The whole unit suite passes: `pnpm test` — 5188a66
- [x] 4.3 `pnpm lint && pnpm typecheck && pnpm build` pass — 5188a66
- [x] 4.4 The full Playwright suite passes, including the new `e2e/dograj.spec.ts`: `pnpm test:e2e` — 5188a66
#### Manual
- [ ] 4.5 On an iPhone and an Android phone (installed PWA): record a take with an instrument, listen to the whole, reload, play it again; the minutes appear in the practice log.
- [ ] 4.6 With wired headphones, the playback contains only the instrument over the backing. Through the speaker, the backing bleed is audible but in time (T1).
