# Razem w jednym pokoju — Implementation Plan

## Overview

Together (Razem) lets several players in one room play to the same backing track on their own phones: the same tempo, the same chords and the same bar, with nothing sent over any network and no microphone. One person chooses style, tempo and key and gets a short room code (and a link); the others type the code or open the link. Every phone then plays a music that is a pure function of the room settings and the shared wall clock, so phones that tap Start at different seconds all enter on the same bar line. The first version only leads (owner direction on issue #26); whether Together should listen at all is left to test F4.

## Current State Analysis

- The backing is already a pure function of `(piece, style, key, step)`: `createSequencer` (`src/graj/music/sequencer.ts:187-223`) counts steps from 0, the piece loops (`locate`, `sequencer.ts:51-67`), and `barStart` is `step % stepsPerBar === 0`. The engine (`src/graj/audio/engine.ts:101-108`) hard-codes the first event at `ctx.currentTime + 0.05` and the sequencer always starts at step 0, so today two phones can never be on the same bar.
- The engine's throttled-tab recovery (`engine.ts:76`, `MAX_LAG_S`) resets `nextTime` to "now" while the sequencer keeps its step: fine for Graj, but it would silently take a Together phone off the shared grid.
- `startGraj` (`src/graj/session.ts:116-250`) always creates a second `AudioContext` and calls `startListening`; Together must not (owner: no microphone). Hidden page ends the Graj session through one path (`session.ts:99-111, 227`).
- The start screen has `Razem` with `route: null` (`src/start/entries.ts:13`), rendered disabled with "wkrótce" (`StartScreen.tsx:22-30`); `Route` is `'start' | 'graj' | 'dziennik'` (`src/start/route.ts:4`) and `StartShell` switches on it (`StartShell.tsx:30-56`). Tests that assert Razem is disabled: `src/start/StartShell.test.tsx:43`, `e2e/graj.spec.ts:92`; `README.md:10` says the two entries are "wkrótce".
- Tempo is 60-140 in steps of 5 (`src/graj/music/theory.ts:4-6, 36-40`), keys 0-11, 3 styles, 1 piece of 4 bars in 4/4 (`src/graj/repertoire/pieces.ts`, `styles.ts`).
- The server side is deny-all for clients (`firestore.rules:5-9`), one `api` function behind `/api/**` (`functions/src/api-router.ts`), and the app has no Firebase client SDK (`package.json:20-27`). Per ADR 0001 the server knows only anonymous device ids; nothing in Together needs it.
- `ctx.currentTime` does not advance while a context is suspended (iOS before `resume()` settles), so a wall-clock to audio-clock mapping taken before the context runs is off by the resume latency.

## Desired End State

- On the start screen `Razem` is live (Dograj się still "wkrótce"). It opens a Together screen at `#razem`.
- A player chooses style, tempo and key (defaults as in Graj) and sees a 4-character room code and a "share" action (Web Share when the browser has it, else copy of the link `…/#razem/<code>`). Another player types the code into "Masz kod?" or opens the link; their screen shows the same settings, read-only.
- Tapping "Graj razem" starts the music at the next bar line of the shared grid (at least 0.3 s ahead), after a short "Wchodzimy za N s" count. All phones that tap during the same bar start on the same instant; a phone that taps later enters at the next bar line on the chord the grid says (the loop is one 4-bar progression, so the chords are the same on every phone at the same moment). The screen shows the chord now, the next chord, and the bar of the piece. No style, tempo or key changes while playing (they would take the phone off the grid): to change, stop and make a new room.
- Together uses no microphone, no `fetch`, no storage and saves nothing (no played minutes: they need listening, which is F4's question). The practice log, Graj and `?spike=nuty` work as before. No account, no ranking, no points (ADR 0002).
- Stop, leaving the screen and hiding the page end the sound. After an end the screen offers "Dołącz ponownie" (new start on the next bar line) and "Wróć".

### Key discoveries

- Because the music is a pure function of its settings and the step, a shared clock is the only thing that has to be shared: no message after the room code is needed, which is why no server, rules or dependency change is needed (Key decisions, `plan-brief.md`).
- The loop position is `floor(epochMs / barMs) mod barsInPiece`, with `barMs = beatsPerBar * 60000 / bpm`; the bar grid is anchored to Unix time, not to the room code, so no stored "start moment" can go stale.
- `step` arithmetic needs an initial step only on a bar line (`startStep = barInPiece * stepsPerBar`), which keeps the sequencer's `barStart` logic unchanged.

## What we're NOT doing

- No microphone, no counting of played minutes, no saved sessions, no `PlaySession` fields (listening is the open F4 question; ADR 0006 allows no audio on the network).
- No server, no Firestore document, no `firestore.rules`, `firebase.json` or `functions/` change, no dependency, no account, no personal data. No WebRTC.
- No QR code (the link and the typed 4-character code are enough for a room); no presence list ("who is here"); no leader who changes tempo or key for everyone live (needs a channel: it would be a polling server, decided after F4).
- No clock-offset measurement against a server and no manual nudge: the clock is the phone's own wall clock behind an injected `now()`; F4 tells us whether skew needs more (follow-up in the brief).
- No note hints (S-02), snapshot (S-04), overdub (S-06), no new pieces or styles, no instrument choice (nothing in Together uses it yet), no screen wake lock.
- No change to the F-01 counter, the Graj screen behaviour, or the practice log.

## Implementation Approach

A shared wall clock plus a deterministic piece. Room settings `(piece, style, bpm, key)` are packed into a 4-character code; both ends derive the same bar grid from `Date.now()` and each phone starts at the next bar line. The engine gets two small, optional capabilities used only by Together: start at a given audio time on a given step, and, when it falls behind, jump back onto the grid instead of skipping ahead. Graj keeps its present behaviour (no options passed).

Alternatives rejected: a Firestore or `api`-function room (needs internet in the room, a new anonymous write endpoint with abuse and cleanup, a data-protection surface for children's devices before the lawyer question O1, and it would still depend on phone clocks unless an offset endpoint is added); clients writing Firestore directly (adds the Firebase SDK, auth and loosens deny-all rules); WebRTC with QR signalling (n-1 exchanges for n phones, ICE trouble on school networks). Advisor (rs-advisor, one round) agreed: serverless first, clock behind an interface, add a stateless time endpoint only if F4 shows more than about 50-100 ms start skew.

The wall clock is read once, when the context is running, to map a target epoch to an audio time: `audioTime = ctx.currentTime + (targetEpochMs - clock.now()) / 1000`. After that the engine runs on the audio clock only (as in Graj). Audio-clock drift of tens of ppm is a few milliseconds over minutes; output latency differences between devices stay and F4 shows them.

## Increments

| # | Name | Phases | Depends on | User-visible | Status | PR |
|---|---|---|---|---|---|---|
| 1 | Together: shared start, tempo and chords in one room | 1-4 | — | yes | in-progress | — |

(The increment is stacked on S-01's branch `feat/graj-z-podkladem/1` by the orchestrator, not by `Depends on`: S-01 is a different change.)

## Critical Implementation Details

- **Room code.** 4 characters, case-insensitive, an unambiguous 32-symbol alphabet (Crockford base32 style: `I`, `L` read as 1, `O` as 0, no `U`), 3 payload characters (15 bits: piece index 3 bits, style index 3 bits, key 4 bits, tempo step `(bpm-60)/5` 5 bits) and 1 check character (catches a typo). Piece and style are the index in `PIECES` / `STYLES`; appending to those lists is safe, reordering changes what an old code means (acceptable: codes live for one lesson), and a test fails when a list outgrows 8 entries. Decoding validates every field against the lists and clamps nothing: a bad code is an error, never a silently different room.
- **Grid.** `barMs = beatsPerBar * 60000 / bpm`; `barIndex = floor(epochMs / barMs)`; `barInPiece = barIndex mod bars.length`; `startStep = barInPiece * stepsPerBar`. Start target = the first bar line at least `MIN_LEAD_MS` (300) after `now`. The grid is a pure module with no clock of its own.
- **Order inside the tap.** Create the one `AudioContext` and call `resume()` synchronously in the tap (iOS). Only when the context reports `running` (or after a 2 s fallback) read the clock, pick the target bar line, map it to audio time and start the engine, so resume latency is never inside the mapping. The screen counts down to the target from the clock.
- **Stays on the grid.** `createSequencer(initial, piece, startStep)`; the engine gets optional `{ startStep, startAtAudioTime, resync }`. Without `resync` its lag handling is unchanged (Graj). With it, a lag longer than `MAX_LAG_S` calls `resync()`, which returns the next bar line `{ audioTime, step }`, and the sequencer `seek`s to that step (bar lines only, so `barStart` stays right).
- **Locked settings.** Together exposes no `setStyle`, `setTempo` or `setKey`; the screen shows them read-only.
- **No network, no microphone, enforced by tests.** The Together code imports nothing from `src/played-minutes/` and nothing that calls `fetch`; a unit test fails if `getUserMedia` or `fetch` is called during a whole session, and the e2e spec asserts the same in a real browser.
- **Clock.** `Clock = { now(): number }`, default `Date.now`; the only place the wall clock is read for timing. A phone whose clock was set by hand will be off the grid; the screen says nothing about it in this version (F4 measures; follow-up in the brief).

## Phase 1: Shared grid, room code, and an engine that can start on the grid

### Overview
The music-side building blocks, all testable without a screen or a real clock: pure grid and room-code modules, a sequencer that starts at and seeks to a step, and an engine that starts at a given audio time and can jump back onto the grid.

### Required changes
#### 1. Grid and clock
- **File**: `src/together/grid.ts`, `src/together/grid.test.ts`
- **Goal**: Turn room settings and an epoch time into grid positions, so all phones agree.
- **Contract**: `Clock` interface and `systemClock`; `barMs(settings, piece)`; `nextBarLine(nowMs, settings, piece, minLeadMs): { epochMs, step, barInPiece }`; `positionAt(epochMs, settings, piece): { barIndex, barInPiece, step }`; `audioTimeFor(currentTime, nowMs, targetEpochMs): number`. Pure; no `Date.now()` inside.

#### 2. Room code
- **File**: `src/together/roomCode.ts`, `src/together/roomCode.test.ts`
- **Goal**: Pack and unpack the room settings into the 4-character code.
- **Contract**: `encodeRoom(settings: RoomSettings): string`, `decodeRoom(input: string): RoomSettings | null` (trims, upper-cases, maps look-alike characters, rejects wrong length, bad check character and indexes outside the lists); `RoomSettings = { pieceId, styleId, bpm, key }`; `roomLink(origin-less hash, code)` helper returning `#razem/<code>`; `parseRoomHash(hash): string | null`.

#### 3. Sequencer start and seek
- **File**: `src/graj/music/sequencer.ts`, `src/graj/music/sequencer.test.ts`
- **Goal**: Let a sequencer start at a bar line and jump to another.
- **Contract**: `createSequencer(initial, piece?, startStep = 0)`; `Sequencer.seek(step)` (sets the next step; callers pass bar lines). Existing behaviour with the defaults is unchanged.

#### 4. Engine start-at and resync
- **File**: `src/graj/audio/engine.ts`, `src/graj/audio/engine.test.ts`
- **Goal**: Start the backing at a chosen audio time on a chosen step, and stay on the grid after a stall.
- **Contract**: `createBackingEngine(ctx, initial, deps?, options?: { piece?, startStep?, startAtAudioTime?, resync?: () => { audioTime: number; step: number } })`. With no options the engine behaves exactly as before; `start()` stays synchronous and the master gain is still set once.

### Success criteria
#### Automated
- Grid tests pass: the bar line and step are the same for two phones whose "now" differs inside one bar, differ by one bar across a bar line, and `nextBarLine` honours the minimum lead; a 4-bar loop wraps; non-integer bar lengths (85 BPM) agree across calls.
- Room-code tests pass: every combination of piece, style, key and the 17 tempos round-trips; case, spaces and look-alike characters are accepted; a changed character is rejected by the check character; unknown indexes are rejected; the list-size guard test fails when a list has more than 8 entries.
- Sequencer tests pass: a sequencer started at step 4 emits the same events and chords as a default one after 4 steps; `seek` to a bar line continues on that bar; the defaults are unchanged.
- Engine tests pass: with `startAtAudioTime` the first note is scheduled at that time and `start()` is synchronous; a lag beyond `MAX_LAG_S` with `resync` continues on the returned step and time, and without `resync` behaves as before; Graj's existing engine tests pass untouched.
- `pnpm lint && pnpm typecheck` passes.
#### Manual
- None.

## Phase 2: Together session (no microphone)

### Overview
A session controller that makes one audio context, starts on the next shared bar line, reports the chord and the countdown, and ends through one path.

### Required changes
#### 1. Session
- **File**: `src/together/session.ts`, `src/together/session.test.ts`
- **Goal**: `startTogether` is called inside the tap; plays the room's settings on the shared grid and ends cleanly.
- **Contract**: `startTogether({ room: RoomSettings, clock?, createContext?, createEngine?, after?, every?, onPageHidden? }): TogetherSession` with `state(): { phase: 'waiting' | 'playing' | 'ended'; startsInMs: number | null; chord: string | null; nextChord: string | null; barInPiece: number | null; settings }`, `subscribe(cb)`, `stop()` (idempotent). It creates exactly one context and resumes it in the tap, starts the engine at the grid target once the context runs (2 s fallback), passes `resync` that returns the next bar line, ends on `stop`, on a hidden page and on an engine error (closing the context after a short ramp, as in Graj). It never imports `src/played-minutes/`, never saves and never calls `fetch` or `getUserMedia`.

### Success criteria
#### Automated
- Session tests pass with a fake context and fake clock: one context is created and resumed before the first await; the engine starts at the next bar line at least 0.3 s ahead and not before the context runs; two sessions started at different times with different `currentTime` origins schedule the same chord at the same wall-clock time (the shared-grid promise); settings reach the engine unchanged and there is no setter.
- Session tests pass: a lag calls `resync` and lands on a bar line; `stop`, page hidden and an engine error end once and close the context; after `stop` nothing is scheduled.
- A session test fails if `getUserMedia` or `fetch` is called during a whole session (the no-network, no-microphone rule).
- `pnpm lint && pnpm typecheck` passes.
#### Manual
- None.

## Phase 3: Together screen, route and start-screen entry

### Overview
The screen the players see, the `#razem` and `#razem/<code>` routes, and Razem switched on.

### Required changes
#### 1. Screen and copy
- **File**: `src/together/TogetherScreen.tsx`, `src/together/copy.ts`, `src/together/index.ts`, `src/together/TogetherScreen.test.tsx`
- **Goal**: Choose settings and see the code, join with a code, start, follow the chord, stop. Large touch targets, Polish copy, same visual language as `GrajScreen` (steppers reused or copied locally, not imported from Graj internals that are not exported).
- **Contract**: `TogetherScreen({ onBack, initialCode?, start? = startTogether, share? })`. Create view: style radio group, tempo and key steppers, the room code (testid `room-code`), "Udostępnij" (only when Web Share exists; otherwise "Skopiuj link"), "Masz kod?" text field with "Dołącz", button "Graj razem". Join view (a valid `initialCode` or a typed one): settings read-only, the same start button; an invalid code shows "Ten kod nie pasuje. Sprawdź go jeszcze raz." and stays on the create view. Waiting: "Wchodzimy za N s". Playing: `chord`, "Następny akord", "Takt N z 4", "Skończ". Ended: "Dołącz ponownie" and "Wróć". Unmount stops the session. No points, no timing judgement, no rankings.

#### 2. Route and entry
- **File**: `src/start/route.ts`, `src/start/route.test.ts`, `src/start/entries.ts`, `src/start/StartShell.tsx`, `src/start/StartShell.test.tsx`
- **Goal**: Razem opens Together; `#razem/<code>` opens it with the code filled in.
- **Contract**: `Route` gains `'razem'`; `parseRoute` maps `#razem` and `#razem/<anything>` to it; `routeHash('razem')` is `#razem`; the shell passes `initialCode` from `parseRoomHash(window.location.hash)`. `ENTRIES` Razem gets `route: 'razem'` and a hint that says it is for a room full of players ("Gra razem w jednym pokoju"); Dograj się stays `null` ("wkrótce"). Together is in the main chunk (like Graj), so it works offline.

### Success criteria
#### Automated
- Screen tests pass: the code shows for the chosen settings and changes with them; a typed valid code switches to read-only settings equal to the encoded ones; an invalid code shows the message; Start calls the session once with the room settings; waiting, playing and ended views render from the session state; unmount stops the session; no control changes style, tempo or key while playing.
- Route and shell tests pass: `#razem` and `#razem/CODE` open Together, `CODE` reaches the screen, Razem is enabled, only one "wkrótce" remains, unknown hashes still show the start screen, `#graj` and `#dziennik` are unchanged.
- `pnpm test` (the full unit suite) passes.
- `pnpm lint && pnpm typecheck && pnpm build` passes.
#### Manual
- None.

## Phase 4: End-to-end checks, README and the room test

### Overview
Prove in a real browser that Together starts, shows chords and uses neither the microphone nor the network; keep the earlier specs green; document the feature; list what only a room of phones can show.

### Required changes
#### 1. End-to-end spec
- **File**: `e2e/razem.spec.ts`
- **Goal**: Two pages in one browser context open the same room code and both play; neither uses the microphone or the network after load.
- **Contract**: spy on `navigator.mediaDevices.getUserMedia` and record requests; both pages reach the playing view with a running `AudioContext` and show a chord of the piece; after load no `/api` or other network request is made by Together; reload on `#razem/<code>` keeps the room; the screen works offline after the service worker is ready.

#### 2. Existing spec and docs
- **File**: `e2e/graj.spec.ts`, `README.md`
- **Goal**: Razem is no longer disabled; README names Together and the one-line explanation of how phones find each other.
- **Contract**: the `graj.spec.ts` start-screen assertion becomes "Razem is enabled" (Dograj się stays disabled); README start-screen sentence and a short "Together" paragraph (room code, shared wall clock, no server, no microphone).

### Success criteria
#### Automated
- `pnpm test:e2e` passes: the new `razem.spec.ts`, the updated `graj.spec.ts`, all practice-log specs and the spike spec.
- `pnpm test`, `pnpm lint`, `pnpm typecheck` and `pnpm build` pass.
- `git diff --stat` shows no change under `functions/`, `firestore.rules`, `firebase.json`, `package.json` or `pnpm-lock.yaml`.
#### Manual
- With 2-3 real phones in one room, opening the same code, tapping Start within a few seconds of each other: the music is audibly on the same beat and the same chord (a rough first look at the F4 question; not a pass/fail gate, the F4 owner measures drift).
- Over a whole piece (a few minutes) the phones do not drift apart by more than the room can hear; if they do, note the phones and the offset for the F4 write-up.
- On iOS Safari the sound starts after the tap and the countdown ends on the bar line (the resume order is unverified there).

## Testing Strategy

Vitest for the pure modules, the sequencer and engine options (fake context, fake timer, as the Graj engine tests), the session (fake clock and context, two "phones" with different audio-clock origins) and the screen (React Testing Library, injected session). Playwright for a real browser: two pages, running `AudioContext`s, no `getUserMedia`, no network requests, reload and offline. Skew between real phones cannot be tested here: it is the manual look above and test F4.

## Performance Notes

The scheduler is the existing lookahead loop; `resync` runs only after a stall. The session adds one interval for the countdown while waiting.

## References

- Roadmap slice S-08 and open question 11: `context/foundation/roadmap.md`; PRD v2 FR-005, US-04: `context/prd/prd-v2.md`; ADR 0006, ADR 0001, ADR 0002: `context/discovery/decisions/`; test card `context/discovery/tests/F4-together-in-one-room.md`.
- S-01 plan and code it builds on: `context/archive/2026-12-07-graj-z-podkladem/plan.md`, `src/graj/`, `src/start/`.

## Progress

### Phase 1: Shared grid, room code, and an engine that can start on the grid
#### Automated
- [x] 1.1 Grid tests pass: same bar line and step for phones whose "now" differs inside one bar, one bar apart across a bar line, minimum lead honoured, 4-bar loop wraps, 85 BPM agrees — 791328a
- [x] 1.2 Room-code tests pass: all combinations round-trip, case and look-alikes accepted, typo rejected by the check character, unknown indexes rejected, list-size guard — 791328a
- [x] 1.3 Sequencer tests pass: start step and `seek` continue on the right bar; defaults unchanged — 791328a
- [x] 1.4 Engine tests pass: `startAtAudioTime` honoured and `start()` synchronous; `resync` lands on the returned step and time; Graj engine tests untouched and green — 791328a
- [x] 1.5 `pnpm lint && pnpm typecheck` passes — 791328a
#### Manual

### Phase 2: Together session (no microphone)
#### Automated
- [x] 2.1 Session tests pass: one context created and resumed before the first await; start at the next bar line at least 0.3 s ahead and only once the context runs; two sessions with different audio-clock origins schedule the same chord at the same wall-clock time; no setters — a7458e5
- [x] 2.2 Session tests pass: lag calls `resync` onto a bar line; `stop`, hidden page and engine error end once and close the context; nothing scheduled after `stop` — a7458e5
- [x] 2.3 A whole session calls neither `getUserMedia` nor `fetch` — a7458e5
- [x] 2.4 `pnpm lint && pnpm typecheck` passes — a7458e5
#### Manual

### Phase 3: Together screen, route and start-screen entry
#### Automated
- [x] 3.1 Screen tests pass: code follows the settings, a typed valid code makes the settings read-only and equal, an invalid code shows the message, Start calls the session once, waiting, playing and ended views, unmount stops, nothing changes the settings while playing — fc15c86
- [x] 3.2 Route and shell tests pass: `#razem` and `#razem/CODE` open Together with the code, Razem enabled and one "wkrótce" left, unknown hash is the start screen, `#graj` and `#dziennik` unchanged — fc15c86
- [x] 3.3 `pnpm test` (full unit suite) passes — fc15c86
- [x] 3.4 `pnpm lint && pnpm typecheck && pnpm build` passes — fc15c86
#### Manual

### Phase 4: End-to-end checks, README and the room test
#### Automated
- [x] 4.1 `pnpm test:e2e` passes: new `razem.spec.ts` (two pages play, no microphone, no network request, reload, offline), updated `graj.spec.ts`, practice-log specs, spike spec — 02cb6ee
- [x] 4.2 `pnpm test && pnpm lint && pnpm typecheck && pnpm build` passes — 02cb6ee
- [x] 4.3 No change under `functions/`, `firestore.rules`, `firebase.json`, `package.json` or `pnpm-lock.yaml` — 02cb6ee
#### Manual
- [ ] 4.4 With 2-3 real phones in one room and the same code, the music is audibly on the same beat and chord
- [ ] 4.5 Over a few minutes the phones do not drift audibly; offsets are noted for the F4 write-up
- [ ] 4.6 On iOS Safari the sound starts after the tap and the countdown ends on the bar line
