# Played minutes counted from the microphone — Implementation Plan

## Overview
Roadmap slice F-01 of PRD v2. The app listens to the microphone while the player plays, decides frame by frame whether an instrument is heard, counts those played minutes per session, stores each session on the phone and shows the weekly total on the home screen. This is the main measure of PRD v2 (ADR 0003): every later slice (S-01 Graj, S-04 snapshot) and the F1/T1/T2 tests count minutes from this module. Nothing leaves the device, nothing is graded.

## Current State Analysis
- The spike already opens the microphone with processing off (`src/spike-nuty/audio/mic.ts:46-65`) and polls an `AnalyserNode` every 20 ms into `PitchFrame { timeMs, hz, clarity, levelDb }` with pitchy (`src/spike-nuty/audio/pitchTracker.ts:22-67`). Its tracker stores every frame and is tied to a metronome downbeat, so it does not fit an open-ended session.
- The spike's voiced gate is single-note strict: clarity >= 0.9, level >= -50 dB, a note ends after 60 ms of dropout (`src/spike-nuty/logic/segment.ts:30-37,130-139`). It would undercount chords (piano, guitar), which PRD v2 says must count minutes from day one (`context/prd/prd-v2.md:153`).
- Persistence is IndexedDB behind an append-only migration list (`src/storage/migrations.ts:21-50`, currently 5 migrations; `src/storage/db.test.ts:18` hardcodes version 5). Stores wrap it with `createConnection` (`src/practice-time/practiceTimeStore.ts:42-60`). An older build opens a newer database as is (`src/storage/db.ts:75-79`), so an additive migration is rollback-safe.
- Day and week keys are local-time helpers (`src/practice/week.ts:12-21`, Monday to Sunday).
- The home screen is a stack of cards in `src/App.tsx:73-93`; the spike is a separate lazy route switched in `src/main.tsx:35-41`. No `Permissions-Policy` header blocks the microphone (`firebase.json`, `index.html`).
- Playwright can use Chromium's fake microphone (`e2e/spike-nuty-narrow.spec.ts:3-11`); unit tests use jsdom with injected fakes.
- Assumptions left to T1/T2, not solved here: a backing track from the speaker is not yet present (S-01), and the thresholds below are guesses until real recordings exist.

## Desired End State
On the home screen of a player with a profile there is a "Zagrane minuty" card. It shows played minutes of this week and of last week. The player taps "Zacznij grać" (microphone permission on first use), plays any instrument, sees a live "Słyszę, że grasz" / "Czekam na granie" state with the played time so far, and taps "Skończ". The session is saved on the phone (played time and total time) and the weekly totals update, also after a reload and offline. If no playing was heard, the card says so instead of saving an empty session. The practice log, weekly goal, badges and the hidden spike (`?spike=nuty`) behave exactly as before.

### Key discoveries
- Reusable as is: `openMic`, `createAudioContext`, `MicError` (`src/spike-nuty/audio/mic.ts`), `PitchDetector` usage pattern (`pitchTracker.ts:30-52`), `PitchFrame` shape.
- Not reusable: the spike's segmenter and `isVoicedFrame` gate (note-oriented) and `createPitchTracker` (stores frames, needs a downbeat).

## What we're NOT doing
- No backing track, no Graj/Dograj się/Razem entries, no start-screen redesign, no instrument chooser (S-01 and later).
- No snapshot, note description, tempo detection or weekly report (S-04, S-05).
- No grading of playing, goals for minutes, streaks, rankings or currency (ADR 0002, ADR 0003).
- No network, accounts, telemetry or export of minutes (ADR 0001 without account); the F1 weekly summary is read off the card by hand.
- No change to the spike's behaviour, to the practice log, or to existing migrations.
- No handling of speaker backing track leakage or headphones detection (T1 decides).

## Implementation Approach
A pure, unit-testable core plus thin browser glue:
1. A **heard gate** (separate from the spike's note gate): a frame counts as "instrument heard" when its level is at least `max(-50 dB, ambient floor + 12 dB)` and either detector clarity >= 0.5 or the level has stayed well above the floor and steady for about 300 ms (covers chords where clarity is low). The ambient floor is tracked as a slowly-falling minimum of the level. A **played-time counter** turns the frame stream into played milliseconds: an onset needs about 300 ms of heard frames, the time inside a run counts (including the 300 ms that confirmed it), and silent gaps up to about 2 s inside playing are bridged (rests, breaths) and counted, longer gaps are not. All constants live in one file so T1/T2 can retune them.
2. A **session record** per listening session in a new additive IndexedDB store, summed per local week.
3. A **listener** that wires mic, analyser and pitchy into the counter without storing frames, and a **card** that drives it.
Chosen over reusing the spike gate unchanged (undercounts chords) and over a level-only gate (counts speech and noise, inflating the main measure); advisor consulted, see brief.

## Increments
| # | Name | Phases | Depends on | User-visible | Status | PR |
|---|---|---|---|---|---|---|
| 1 | Played minutes from the microphone | 1-4 | — | yes | in-progress | — |

## Critical Implementation Details
- **Audio lifecycle**: `AudioContext` and `getUserMedia` start inside the Start tap (iOS needs a gesture). Stop and an automatic stop on `visibilitychange` to hidden / `pagehide` both finalize the session through one path, because iOS suspends the microphone in the background and the session must not keep counting. A best-effort Screen Wake Lock is requested while a session runs and released on stop; failure is ignored.
- **No frame buffer**: the listener passes each frame to the counter and keeps only running totals, so a long session does not grow memory.
- **Local day**: a session's `day` is the local date of its start (`dayKey` from `src/practice/week.ts`), not UTC.
- **Honest empty result**: `playedMs === 0` is not saved; the card says no playing was heard (ADR 0003: say it could not hear instead of guessing).

## Phase 1: Heard gate and played-time counter (pure logic)
### Overview
A dependency-free module that classifies frames and accumulates played time, with synthetic-frame tests.

### Required changes
#### 1. Heard gate
- **File**: `src/played-minutes/heard.ts` (+ `heard.test.ts`)
- **Goal**: decide whether the instrument is heard in a frame, for any instrument including chords, tracking the ambient floor.
- **Contract**: `HeardFrame { timeMs: number; hz: number | null; clarity: number; levelDb: number }` (structurally compatible with the spike's `PitchFrame`); exported tunable `HEARD_OPTIONS` (min level -50 dB, floor margin 12 dB, clarity 0.5, steady-level window 300 ms) and a stateful `createHeardGate(options?)` with `push(frame): boolean`.

#### 2. Played-time counter
- **File**: `src/played-minutes/counter.ts` (+ `counter.test.ts`)
- **Goal**: accumulate played milliseconds from heard/not-heard frames with onset confirmation and gap bridging.
- **Contract**: `createPlayedCounter(options?)` with `push(frame): { heard: boolean; playing: boolean }`, `playedMs(): number`, `elapsedMs(): number`; options in the same tunable file (onset 300 ms, bridge gap 2000 ms).

### Success criteria
#### Automated
- `pnpm vitest run src/played-minutes/heard.test.ts src/played-minutes/counter.test.ts` passes: silence counts 0; a steady clarity-0.9 tone for 10 s counts about 10 s; a low-clarity (0.3) steady loud signal counts as heard; unpitched low-level noise counts 0; a 150 ms blip counts 0; a 1 s rest inside playing is counted; a 5 s rest is not
- `pnpm lint && pnpm typecheck` passes
#### Manual
- None

## Phase 2: Session persistence
### Overview
An additive migration and a store that saves sessions and sums a week.

### Required changes
#### 1. Migration v6
- **File**: `src/storage/migrations.ts`, `src/storage/db.test.ts`
- **Goal**: append `playSessions` (keyPath `id`, non-unique index `byDay` on `day`); never touch existing migrations.
- **Contract**: database version becomes 6 (`db.test.ts` expects 6); rollback = additive, an older build opens the v6 database as is (`db.ts:75-79`), the new store is simply ignored.

#### 2. Play session store
- **File**: `src/played-minutes/playSessionStore.ts` (+ `playSessionStore.test.ts`), `src/played-minutes/index.ts`
- **Goal**: save a finished session and read weekly totals, mirroring `practiceTimeStore.ts`.
- **Contract**: `PlaySession { id: string; startedAt: string; endedAt: string; day: string; playedMs: number; totalMs: number }`; `PlaySessionStore { save(session): Promise<PlaySession>; weekTotals(now: Date): Promise<{ thisWeekMs: number; lastWeekMs: number }> }`; `save` rejects `playedMs <= 0` or `playedMs > totalMs`; `createIndexedDbPlaySessionStore(open?)`; week boundaries via `weekDays`/`dayKey` (local, Monday to Sunday).

### Success criteria
#### Automated
- `pnpm vitest run src/storage src/played-minutes/playSessionStore.test.ts` passes: fresh database reaches version 6 with the `playSessions` store and `byDay` index; a version-5 database upgrades to 6 keeping its existing stores and data; sessions near local midnight and on week boundaries land in the right week; invalid sessions are rejected
- `pnpm lint && pnpm typecheck` passes
#### Manual
- None

## Phase 3: Live listener and card
### Overview
The browser glue and the home-screen card.

### Required changes
#### 1. Listener
- **File**: `src/played-minutes/listener.ts` (+ test with a fake AudioContext / analyser)
- **Goal**: open the mic via the spike's `openMic`/`createAudioContext`, poll an `AnalyserNode` about every 20 ms with pitchy into the counter, expose live state, finalize on stop, `visibilitychange` hidden and `pagehide`; request a best-effort wake lock.
- **Contract**: `startListening(deps?): Promise<Listening>` where `Listening { subscribe(cb: (s: { playing: boolean; playedMs: number; elapsedMs: number }) => void): () => void; stop(): FinishedSession }`; rejects with the spike's `MicError` kinds (`denied`, `unavailable`, `other`); `deps` lets tests inject the audio pieces and the clock.

#### 2. Card and copy
- **File**: `src/played-minutes/PlayedMinutesCard.tsx`, `src/played-minutes/copy.ts` (+ `PlayedMinutesCard.test.tsx`, `copy.test.ts`)
- **Goal**: "Zagrane minuty" card with this-week and last-week minutes, a start button, a live state text (text, not colour alone) with played time, a stop button, the finished-session message, a clear Polish message for denied or missing microphone, and the "no playing heard" message. Large touch targets like the neighbouring cards. No goals, streaks or comparison with other people (ADR 0002).
- **Contract**: props `{ store?: PlaySessionStore; start?: typeof startListening; now?: () => Date }`; Polish copy with correct minute plurals (minuta/minuty/minut) and "less than a minute" wording.

#### 3. Home screen placement
- **File**: `src/App.tsx` (+ `src/App.test.tsx` if the card order is asserted)
- **Goal**: render the card in the profile state after `PracticeTimeCard`; the practice log and the spike route in `src/main.tsx` stay untouched.
- **Contract**: card failure to load never breaks the home screen (same pattern as `PracticeTimeCard`).

### Success criteria
#### Automated
- `pnpm vitest run src/played-minutes src/App.test.tsx` passes: card shows totals, start moves to the listening state, a fake heard stream advances the played time, stop saves one session and refreshes the totals, a denied microphone shows the message and saves nothing, a session with no playing heard saves nothing and says so, a hidden page finalizes the session once
- `pnpm test` passes (existing suites, including the spike's, unchanged)
- `pnpm lint && pnpm typecheck && pnpm build` passes
#### Manual
- On a real iPhone and an Android phone, with the installed web app, playing an instrument near the phone raises "Słyszę, że grasz" and the played minutes; silence and talking in a quiet room do not

## Phase 4: End-to-end check
### Overview
One Playwright test against the production build with Chromium's fake microphone.

### Required changes
#### 1. E2E spec
- **File**: `e2e/played-minutes.spec.ts`
- **Goal**: create a profile, start a session on the fake microphone (permission granted), stop, see a saved session in the totals, reload and see the totals persist, and see the card still work offline.
- **Contract**: `test.use` with `permissions: ['microphone']` and the fake-device launch args, as in `e2e/spike-nuty-narrow.spec.ts`; no assertion on an exact minute value (the fake beep is not an instrument), only that a session with heard time is shown and persists.

### Success criteria
#### Automated
- `pnpm test:e2e e2e/played-minutes.spec.ts` passes
- `pnpm test:e2e` passes (existing specs, including `spike-nuty-narrow.spec.ts`)
#### Manual
- None

## Testing Strategy
- Unit (Vitest): gate and counter on synthetic frames (the tunable constants are pinned by tests, so retuning is a visible change); store and migration with `fake-indexeddb` as the existing store tests do; listener and card with injected fakes.
- E2E (Playwright): the fake microphone path above.
- Manual on real phones: quiet-room false positives and a real instrument; recorded as the starting data for T1/T2.

## Performance Notes
Polling stays at about 20 ms with a 2048-sample window (as the spike); no frame buffer, so memory is constant during long sessions.

## Migration Notes
Migration v6 only adds the `playSessions` store and its index. Rollback: nothing to undo on the device; a rolled-back build opens the v6 database without upgrading (`src/storage/db.ts:75-79`) and ignores the extra store. Existing migrations are not edited.

## References
- Roadmap slice F-01 and Backlog Handoff row: `context/foundation/roadmap.md:77-92,351`
- PRD v2 `context/prd/prd-v2.md` (Success Criteria main measure, US-05, line 153); ADR 0003 `context/discovery/decisions/0003-joy-of-playing-and-played-minutes.md`; ADR 0002; tests F1, T1, T2 in `context/discovery/tests/`
- Spike audio code: `src/spike-nuty/audio/mic.ts`, `src/spike-nuty/audio/pitchTracker.ts`, `src/spike-nuty/logic/segment.ts`
- Storage pattern: `src/storage/migrations.ts`, `src/practice-time/practiceTimeStore.ts`

## Progress

### Phase 1: Heard gate and played-time counter (pure logic)
#### Automated
- [x] 1.1 `pnpm vitest run src/played-minutes/heard.test.ts src/played-minutes/counter.test.ts` passes: silence counts 0; a steady clarity-0.9 tone for 10 s counts about 10 s; a low-clarity (0.3) steady loud signal counts as heard; unpitched low-level noise counts 0; a 150 ms blip counts 0; a 1 s rest inside playing is counted; a 5 s rest is not — 1adc78a
- [x] 1.2 `pnpm lint && pnpm typecheck` passes — 1adc78a
#### Manual

### Phase 2: Session persistence
#### Automated
- [x] 2.1 `pnpm vitest run src/storage src/played-minutes/playSessionStore.test.ts` passes: fresh database reaches version 6 with the `playSessions` store and `byDay` index; a version-5 database upgrades to 6 keeping its existing stores and data; sessions near local midnight and on week boundaries land in the right week; invalid sessions are rejected — 26c9515
- [x] 2.2 `pnpm lint && pnpm typecheck` passes — 26c9515
#### Manual

### Phase 3: Live listener and card
#### Automated
- [x] 3.1 `pnpm vitest run src/played-minutes src/App.test.tsx` passes: card shows totals, start moves to the listening state, a fake heard stream advances the played time, stop saves one session and refreshes the totals, a denied microphone shows the message and saves nothing, a session with no playing heard saves nothing and says so, a hidden page finalizes the session once — 89b87a0
- [x] 3.2 `pnpm test` passes (existing suites, including the spike's, unchanged) — 89b87a0
- [x] 3.3 `pnpm lint && pnpm typecheck && pnpm build` passes — 89b87a0
#### Manual
- [ ] 3.4 On a real iPhone and an Android phone, with the installed web app, playing an instrument near the phone raises "Słyszę, że grasz" and the played minutes; silence and talking in a quiet room do not

### Phase 4: End-to-end check
#### Automated
- [x] 4.1 `pnpm test:e2e e2e/played-minutes.spec.ts` passes — 03d0178
- [x] 4.2 `pnpm test:e2e` passes (existing specs, including `spike-nuty-narrow.spec.ts`) — 03d0178
#### Manual
