# Graj z podkładem — Implementation Plan

## Overview

A player opens Grajek on a new start screen with three entries, taps Graj, taps their instrument and hears a backing track the app itself generates from chords (Web Audio, no files, no network), well inside a dozen seconds. While it plays they can change style, tempo and key; the F-01 microphone counter runs alongside and the minutes are saved on the phone. The practice log stays reachable from the start screen and the hidden spike `?spike=nuty` is untouched. Repertoire is one public-domain melody's chords in three styles, kept as plain data so the owner can swap it.

## Current State Analysis

- `src/main.tsx:35-45` renders `<App>` (the practice log) for every non-spike URL; there is no start screen and no routing. `App` already owns its own `<main>` and `UpdateBanner` (`src/App.tsx:52-139`).
- F-01 is in place: `startListening` (`src/played-minutes/listener.ts:113`) creates its own `AudioContext` through `deps.createContext`, opens the mic, and finalizes (closing that context) on stop, page hidden or error (`listener.ts:126, 179-189`). It is public through `src/played-minutes/index.ts`. The card (`PlayedMinutesCard.tsx`) lives on the log screen and owns its own start/stop; it stays as is.
- The heard gate takes the first frame as the room and only lets the floor rise while nothing is heard (`src/played-minutes/heard.ts:69-75`); a pitched frame passes with no steadiness test (`heard.ts:93-94`). A speaker backing track is therefore absorbed only if it is already sounding when listening starts and its level stays within about 12 dB.
- `PlaySession` (`src/played-minutes/playSessionStore.ts:13-20`) is validated field by field (`:55-62`); `put` stores extra properties, so optional fields need no migration. `weekTotals` sums `playedMs` only.
- Practice-log e2e specs all open `./` and expect the profile form (18 `goto('./')` calls in 15 specs, e.g. `e2e/profile.spec.ts:10`); the spike spec opens `./?spike=nuty` (`e2e/spike-nuty-narrow.spec.ts:18`). The push notification click opens `scope` (`public/push-sw.js:42-50`, asserted in `src/push/push-sw.test.ts:75`).
- `INSTRUMENT_PRESETS` (`src/profile/instruments.ts:7-16`) and the spike's melody `Wlazł kotek na płotek` (`src/spike-nuty/logic/melodies.ts:49-53`, 4/4, notes G E E F | D D C E | G E E F | D D C) exist; no audio synthesis exists anywhere in the app.
- No dependency is needed: Web Audio is native; jsdom has no `AudioContext`, so tests use a fake.

## Desired End State

- Opening the app shows one start screen: the three entries Graj, Dograj się, Razem, plus a visible "Dziennik ćwiczeń" link. Dograj się and Razem are shown disabled with "wkrótce" (they become live in S-06 and S-08 without moving anything).
- Graj → a screen of large instrument buttons (the profile's instruments first when a profile exists) → tapping one starts the backing track at once and the session screen: current chord, style choice (3), tempo and key steppers, live "Słyszę, że grasz" state, played minutes, Stop. Style, tempo and key change while it plays, without a gap.
- Stop (or leaving the screen, hiding the page) ends the backing and the listener and saves one session with the played minutes; if nothing was heard nothing is saved and the screen says so. The week total on the practice-log card includes it. A refused or missing microphone does not stop the music; the screen says minutes are not counted.
- `#dziennik` opens the unchanged practice log with a "Strona główna" button; the reminder notification opens it. Reload keeps the view. `?spike=nuty` works as before. No account, no network, no points or streaks (ADR 0002).

### Key discoveries

- Because the gate only copes with a backing track that was audible before listening and has low dynamic range, the backing is designed as "continuous and soft" (a sustained pad in every style, constant master gain, nothing restarts inside a session) and the listener starts only after the first backing sound (advisor consult, brief row 3).
- iOS needs the audio context created and resumed inside the tap; the listener is started ~0.5 s later, so both `AudioContext`s are created synchronously in the tap and the listener receives its pre-made one through `createContext` (`listener.ts:54, 89` make it injectable). The listener closes its own context on error (`listener.ts:126`), so the backing must not share it.
- Hash routing (`#dziennik`, `#graj`) gives Android's Back button and reload for free and keeps `./` as the start URL (`vite.config.ts:35-36`).

## What we're NOT doing

- No note hints (S-02), snapshot (S-04), overdub (S-06), Together (S-08), "play an answer" (S-03), melody check (S-09).
- No changes to the F-01 counter, gate, store schema version or card; no new IndexedDB migration.
- No per-instrument default key or tempo, no transposition for instruments (S-02, ADR 0007): the instrument is only chosen, shown, and stored on the session record.
- No other pieces, no repertoire editor, no audio files, no analytics, no server calls.
- No gate retuning, no echo cancellation against the backing (decision D in the brief; T1 decides).
- No headphone detection, no volume control beyond the phone's own.

## Implementation Approach

Synthesize in the browser: a pure sequencer turns `(piece, style, bpm, key)` into note events per step (testable without audio), and a thin Web Audio engine schedules them with a short lookahead, using oscillators and a noise buffer, so the first sound needs no download and works offline. The alternatives (pre-rendered audio files per style/key, or a sampler library) were rejected: files multiply by 12 keys, add bytes and a load step against the "dozen seconds" bar, and would make the owner's repertoire swap a media job instead of a data edit.

The piece and the styles are data modules (`src/graj/repertoire/`), a piece being a chord progression by scale degree with bars and beats, a style being per-voice step patterns. Swapping the repertoire edits those two files only.

The start screen is a small shell above the existing `App`: it parses the hash, shows the start screen, Graj, or `<App onHome>`; `App` itself is unchanged apart from an optional `onHome` button. Existing e2e specs move to `./#dziennik`.

Minutes in Graj reuse `startListening` and `createIndexedDbPlaySessionStore` from `src/played-minutes/index.ts` unchanged, saving sessions with two optional fields: `withBacking: true` (so T1/F1 can separate backing sessions) and `instrument`.

## Increments

| # | Name | Phases | Depends on | User-visible | Status | PR |
|---|---|---|---|---|---|---|
| 1 | Graj: start screen and backing track | 1-4 | — | yes | in-progress | — |

## Critical Implementation Details

- **Backing level discipline (listener safety).** Every style has a sustained pad voice, so the output level never drops to silence; the loudest step is at most 2x (6 dB) the quietest by the loudness proxy; master gain is constant for the whole session; style, tempo and key changes never stop or restart the sound, and only take effect on the next bar line. Stopping ends the session: a stopped-then-restarted backing against a still-running listener would be counted as playing.
- **Order inside the tap.** Synchronously: create both contexts, `resume()` them, start the engine. After the first backing sound (about 0.5 s) call `startListening({ createContext: () => premade })`. Mic permission may prompt while the music plays; denied or unavailable means the music goes on and the screen says minutes are not counted.
- **Session end is one path.** Stop, listener `finished` (page hidden), mic loss and unmount all end both the engine and the listener once, then save once (same handled-once pattern as `PlayedMinutesCard.tsx` `finish`). Hiding the page also stops the backing (iOS suspends it anyway).
- **Scheduling.** Lookahead scheduler on `ctx.currentTime` (about 25 ms timer, about 120 ms ahead); the first event is scheduled at `currentTime + 0.05` without awaiting `resume()`, so the first sound is not gated by anything but the browser. Time-critical code never reads wall-clock time.
- **Harmony.** Piece in C major, bars of 4 beats: bar 1 C, bar 2 G7 for two beats then C, bar 3 C, bar 4 G7 for two beats then C (the strong-beat notes of the melody are chord tones). Key = a transposition of 0-11 semitones applied to all voices, with the voicing register kept in a fixed window so low keys do not muddy and high keys do not shrill. Key names use Polish major-key names (C-dur, Des-dur, D-dur, Es-dur, E-dur, F-dur, Fis-dur, G-dur, As-dur, A-dur, B-dur, H-dur).
- **Styles (ids, labels, default BPM).** `ballada` "Spokojnie" 80, `pop` "Pop" 100, `ska` "Skocznie" 110. Switching style keeps the current tempo.

## Phase 1: Repertoire data and pure sequencer

### Overview

The musical content as data and the pure logic that turns it into note events. No audio, no UI.

### Required changes

#### 1. Repertoire data
- **File**: `src/graj/repertoire/types.ts`, `src/graj/repertoire/pieces.ts`, `src/graj/repertoire/styles.ts`, `src/graj/repertoire/index.ts`
- **Goal**: One starter piece and three styles as plain, easy-to-swap data with a header comment saying how to add or replace one. The piece carries id, Polish title, origin note ("melodia ludowa, domena publiczna"), beats per bar (4) and the chord progression by scale degree and quality per bar/beat. A style carries id, Polish label, default BPM and per-voice step patterns (pad, bass, comp, kick, hat/offbeat) over a bar.
- **Contract**: `Piece`, `Style`, `PIECES`, `STYLES`, `DEFAULT_PIECE`, `DEFAULT_STYLE_ID`; ids unique; every bar's chord spans sum to `beatsPerBar`.

#### 2. Theory helpers
- **File**: `src/graj/music/theory.ts`
- **Goal**: Transpose a degree/quality to MIDI notes for a key shift, voice a chord inside a fixed register window, name a chord ("C", "G7", transposed) and a key (Polish major names), and clamp tempo and key to their ranges (tempo 60-140 BPM in steps of 5, key 0-11 semitones).
- **Contract**: pure functions, no Web Audio, no React.

#### 3. Sequencer
- **File**: `src/graj/music/sequencer.ts`
- **Goal**: `stepEvents(config, step)` returns the note events of one grid step for the current piece/style/key/tempo (voice, MIDI note or drum kind, start offset in beats, duration in beats, velocity 0-1), and `chordAt(config, step)` the sounding chord for display. Loops the progression forever.
- **Contract**: pure and deterministic; exports a `loudnessProxy(events)` used by the level test (sum of velocities of voices sounding at a step).

### Success criteria

#### Automated
- Repertoire data tests pass: ids unique, 3 styles, one piece, bar lengths match the meter, every style defines a pad voice
- Theory tests pass: transposition, voicing window for all 12 keys, chord and key names, tempo and key clamping
- Sequencer tests pass: events per step, looping over the progression, chord at a step, key change applies from the next bar
- Backing level test passes: in every style and every key no step of the loop is silent and loudest/quietest loudness is at most 2
- `pnpm lint && pnpm typecheck` passes

#### Manual

## Phase 2: Web Audio engine

### Overview

The thin layer that plays sequencer events: oscillator voices, a noise-buffer hi-hat, a lookahead scheduler and live controls.

### Required changes

#### 1. Voices
- **File**: `src/graj/audio/voices.ts`
- **Goal**: Create the sound of each voice (soft pad with slow attack/release, plucked bass, short chord comp, kick, hat) as short-lived nodes routed to one constant-gain master through a gentle compressor; nodes are released after they end.
- **Contract**: `playEvent(ctx, destination, event, atTime)`; no persistent nodes besides master.

#### 2. Engine
- **File**: `src/graj/audio/engine.ts`
- **Goal**: `createBackingEngine(ctx, initial)` runs the scheduler and exposes live controls. `start()` is synchronous (no awaits before the first event is scheduled); `setStyle`, `setTempo` and `setKey` take effect on the next bar line (tempo from the next step); `onChord(cb)` reports the chord for display; `stop()` stops the timer and the master gain ramp and is idempotent. The master gain value is never changed after start.
- **Contract**: takes an `AudioContext`-shaped object and a timer dependency so tests can drive it; does not create or close the context (the session owns it).

### Success criteria

#### Automated
- Engine tests (fake context and fake timer) pass: first event is scheduled within 0.2 s of `start()` on the fake clock and `start()` does not await `resume()`
- Engine tests pass: tempo, style and key changes apply at the right boundary and nothing is rescheduled twice; the master gain is set once
- Engine tests pass: `stop()` is idempotent, clears the timer and schedules nothing afterwards; chord callback follows the progression
- `pnpm lint && pnpm typecheck` passes

#### Manual
- On a real phone each style sounds like a soft, steady backing and is not harsh or clipping at default volume

## Phase 3: Graj session and screen

### Overview

The session controller that starts the backing and the listener in the right order, and the screen that drives it.

### Required changes

#### 1. Session record fields
- **File**: `src/played-minutes/playSessionStore.ts`, `src/played-minutes/index.ts`, `src/played-minutes/playSessionStore.test.ts`
- **Goal**: Add optional `withBacking?: boolean` and `instrument?: string` to `PlaySession` (additive, no migration, `validate` unchanged, `weekTotals` unchanged) and export the card's copy helpers Graj needs (`playedLabel`, `savedMessage`, `liveTimes`, the mic messages) through the module's index instead of deep imports.
- **Contract**: records without the fields stay valid; a saved record keeps them on read-back.

#### 2. Graj session controller
- **File**: `src/graj/session.ts`
- **Goal**: `startGraj({instrument, ...deps})`, called synchronously inside the tap, creates the backing context and the listener context, starts the engine, then after the first backing sound starts the F-01 listener with the pre-made context. Exposes subscribe/state (chord, heard, playedMs, elapsedMs, mic status `pending | listening | denied | unavailable | failed`), the live setters, and `stop()`. Ends both exactly once on stop, on the listener's `finished`, and on page hidden; saves `{id, ...finished, withBacking: true, instrument}` once when `playedMs > 0`, reports `saved | save-failed | no-playing`.
- **Contract**: all collaborators injectable (engine factory, `startListening`, store, timers, clock); mic refusal never stops the engine.

#### 3. Instrument order
- **File**: `src/graj/instruments.ts`
- **Goal**: The instrument buttons: the profile's instruments first (when a profile exists; a failed load is ignored), then the remaining presets, then "Inny instrument".
- **Contract**: pure ordering function over `INSTRUMENT_PRESETS` and profile instrument names.

#### 4. Graj screen
- **File**: `src/graj/GrajScreen.tsx`, `src/graj/copy.ts`
- **Goal**: Instrument choice (large buttons, tapping one starts Graj), then the session view: piece title, current chord large, style radio group (3), tempo and key steppers (big − / + buttons with the value between), the live heard/waiting line and played time, Stop, a "Wróć" button, and the end messages. When the mic is not available the screen says "Podkład gra, ale minuty nie są liczone: nie mam mikrofonu" style copy (in the repo's tone). No points, streaks or comparisons. A running session holds back an app update (`useUnsavedWork`, as the card does).
- **Contract**: `GrajScreen({ onBack, profileStore?, store?, start? })`; unmount ends the session.

### Success criteria

#### Automated
- Store tests pass: a session saved with `withBacking` and `instrument` reads back with them and `weekTotals` still sums it; a record without them is unaffected
- Session tests pass: backing starts before the listener; both contexts created before the first await; a refused mic leaves the backing playing with status `denied`; stop ends both once and saves once with `withBacking: true` and the instrument; no heard playing saves nothing; page hidden ends both; live setters reach the engine
- Screen tests pass: instrument tap starts the session, chord/style/tempo/key controls call the session, Stop shows the saved or no-playing message, unmount stops the session, instrument order puts profile instruments first
- `pnpm lint && pnpm typecheck` passes

#### Manual
- On a real phone with a real instrument and the speaker backing, the minutes counted for a stretch of silence with only the backing playing stay close to zero (first look at the T1 risk; not a pass/fail gate)

## Phase 4: Start screen, routing and end-to-end checks

### Overview

The start screen shell above the existing app, the routing, and the browser checks including the "dozen seconds" bar.

### Required changes

#### 1. Routing and start screen
- **File**: `src/start/route.ts`, `src/start/StartScreen.tsx`, `src/start/StartShell.tsx`, `src/start/copy.ts`, `src/start/index.ts`
- **Goal**: A hash router (`''` start, `#graj`, `#dziennik`; unknown hash is the start screen) read through `hashchange`; the start screen with the three entries (Graj active; Dograj się and Razem disabled with "wkrótce") and a "Dziennik ćwiczeń" link; the shell renders start, Graj, or the practice log, and one `UpdateBanner` on the non-log views. The route module stays tiny and import-free like `src/spike-nuty/route.ts`.
- **Contract**: `StartShell({ practiceStore })`; entries are data-driven so S-06 and S-08 only flip an entry on.

#### 2. App entry points
- **File**: `src/App.tsx`, `src/main.tsx`, `public/push-sw.js`, `src/push/push-sw.test.ts`, `src/App.test.tsx`
- **Goal**: `App` gets an optional `onHome` prop that shows a "Strona główna" button above the practice log (absent when not given, so current tests and behaviour hold); `main.tsx` renders `StartShell` for non-spike URLs (the spike branch stays first); the reminder notification opens `scope + '#dziennik'` (an already open window is still just focused).
- **Contract**: practice-log content and behaviour unchanged.

#### 3. E2E
- **File**: `e2e/*.spec.ts` (the 14 practice-log specs: `goto('./')` becomes `goto('./#dziennik')`), `e2e/graj.spec.ts`
- **Goal**: Keep every existing spec green on the log route. New `graj.spec.ts`, with the fake WAV microphone of `e2e/played-minutes.spec.ts` (silence then a tone) and 4x CPU throttling: from page load, Graj, then an instrument tap, the backing is playing (status shown, a patched `AudioContext` reports `running` with `currentTime` advancing) in under 12 s; style, tempo and key controls change their displayed value; Stop saves and the log card then shows the minutes; a fresh visit shows the three entries and offline reload still opens the start screen and Graj.
- **Contract**: no change to the assertions of the existing specs beyond the URL.

#### 4. Docs
- **File**: `README.md`
- **Goal**: Update the "currently holds" paragraph with the start screen, Graj and where the repertoire data lives.
- **Contract**: prose only.

### Success criteria

#### Automated
- Route and start screen tests pass: hash parsing, three entries (two disabled), log link, shell switches views and back
- `App` and push worker tests pass with the new `onHome` button and the `#dziennik` notification target
- `pnpm test` (full unit suite) passes
- `pnpm lint && pnpm typecheck && pnpm build` passes
- `pnpm test:e2e` (all existing specs on `./#dziennik`, the spike spec, the new `graj.spec.ts`) passes
- `graj.spec.ts` first-sound check: backing running within 12 s of page load under 4x CPU throttling

#### Manual
- On a real phone the whole path (open the app, Graj, instrument, first sound) takes a dozen seconds or less and the start screen is readable at arm's length
- The installed app (home-screen icon) opens the start screen and the practice log is one tap away

## Testing Strategy

Unit (Vitest + jsdom, fake `AudioContext`, fake timers): repertoire data validity, theory, sequencer and the backing-level discipline in Phase 1; engine scheduling in Phase 2; session ordering and end-of-session paths and the screen in Phase 3; routing in Phase 4. E2E (Playwright, mobile Chromium, fake WAV microphone): the first-sound time bar and the full Graj path in Phase 4, plus the full existing suite proving the practice log and the spike unchanged. What no test can prove: how the backing sounds on real speakers and whether the speaker bleed is counted as playing; both are Manual and handed to T1.

## Performance Notes

First sound is the product bar. The engine schedules its first note without awaiting anything but the tap; no audio assets load; Graj code ships in the main bundle (a lazy chunk would add a fetch on the critical path, and the service worker precaches either way). A page that keeps the screen awake is the listener's existing wake lock.

## References

- Roadmap slice S-01 and its Backlog Handoff row: `context/foundation/roadmap.md`
- PRD v2: `context/prd/prd-v2.md` (US-01, FR-001, FR-002, FR-010, US-08, Constraints)
- ADR 0002 (no currency or streaks), ADR 0003 (played minutes, speaker risk): `context/discovery/decisions/`
- F-01 code: `src/played-minutes/` (listener, heard gate, store), `context/archive/2026-12-06-zagrane-minuty-z-mikrofonu/plan-brief.md`
- T1 test card: `context/discovery/tests/T1-backing-track-and-microphone.md`

## Progress

### Phase 1: Repertoire data and pure sequencer
#### Automated
- [x] 1.1 Repertoire data tests pass: ids unique, 3 styles, one piece, bar lengths match the meter, every style defines a pad voice — 9203a97
- [x] 1.2 Theory tests pass: transposition, voicing window for all 12 keys, chord and key names, tempo and key clamping — 9203a97
- [x] 1.3 Sequencer tests pass: events per step, looping over the progression, chord at a step, key change applies from the next bar — 9203a97
- [x] 1.4 Backing level test passes: in every style and every key no step of the loop is silent and loudest/quietest loudness is at most 2 — 9203a97
- [x] 1.5 `pnpm lint && pnpm typecheck` passes — 9203a97
#### Manual

### Phase 2: Web Audio engine
#### Automated
- [x] 2.1 Engine tests (fake context and fake timer) pass: first event is scheduled within 0.2 s of `start()` on the fake clock and `start()` does not await `resume()` — c608a4b
- [x] 2.2 Engine tests pass: tempo, style and key changes apply at the right boundary and nothing is rescheduled twice; the master gain is set once — c608a4b
- [x] 2.3 Engine tests pass: `stop()` is idempotent, clears the timer and schedules nothing afterwards; chord callback follows the progression — c608a4b
- [x] 2.4 `pnpm lint && pnpm typecheck` passes — c608a4b
#### Manual
- [ ] 2.5 On a real phone each style sounds like a soft, steady backing and is not harsh or clipping at default volume

### Phase 3: Graj session and screen
#### Automated
- [x] 3.1 Store tests pass: a session saved with `withBacking` and `instrument` reads back with them and `weekTotals` still sums it; a record without them is unaffected — b6165c4
- [x] 3.2 Session tests pass: backing starts before the listener; both contexts created before the first await; a refused mic leaves the backing playing with status `denied`; stop ends both once and saves once with `withBacking: true` and the instrument; no heard playing saves nothing; page hidden ends both; live setters reach the engine — b6165c4
- [x] 3.3 Screen tests pass: instrument tap starts the session, chord/style/tempo/key controls call the session, Stop shows the saved or no-playing message, unmount stops the session, instrument order puts profile instruments first — b6165c4
- [x] 3.4 `pnpm lint && pnpm typecheck` passes — b6165c4
#### Manual
- [ ] 3.5 On a real phone with a real instrument and the speaker backing, the minutes counted for a stretch of silence with only the backing playing stay close to zero (first look at the T1 risk; not a pass/fail gate)

### Phase 4: Start screen, routing and end-to-end checks
#### Automated
- [x] 4.1 Route and start screen tests pass: hash parsing, three entries (two disabled), log link, shell switches views and back — eb3ed91
- [x] 4.2 `App` and push worker tests pass with the new `onHome` button and the `#dziennik` notification target — eb3ed91
- [x] 4.3 `pnpm test` (full unit suite) passes — eb3ed91
- [x] 4.4 `pnpm lint && pnpm typecheck && pnpm build` passes — eb3ed91
- [x] 4.5 `pnpm test:e2e` (all existing specs on `./#dziennik`, the spike spec, the new `graj.spec.ts`) passes — eb3ed91
- [x] 4.6 `graj.spec.ts` first-sound check: backing running within 12 s of page load under 4x CPU throttling — eb3ed91
#### Manual
- [ ] 4.7 On a real phone the whole path (open the app, Graj, instrument, first sound) takes a dozen seconds or less and the start screen is readable at arm's length
- [ ] 4.8 The installed app (home-screen icon) opens the start screen and the practice log is one tap away
