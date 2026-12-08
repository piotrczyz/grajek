# Zagraj odpowiedź — Implementation Plan

## Overview
While the backing track plays, the player can turn on the "play an answer" game on the Graj screen (FR-011, US-02). The app then alternates bar by bar over the running backing: one bar in which it plays a short phrase built from the notes of the current chord ("Posłuchaj…"), and one bar in which it is the player's turn ("Twoja kolej") to answer in their own way. The app never listens to, compares or rates the answer: there is no right or wrong answer, no score, no counter of answers (PRD v2 US-02 acceptance criteria, ADR 0002). Minutes keep being counted as before.

## Current State Analysis
Confirmed against the code of S-01 and S-02 (branch `feat/zagraj-odpowiedz/1`, on top of `feat/podpowiedz-dzwiekow-do-akordu/1`):
- The backing is produced by a pure sequencer, one eighth-note step at a time (`src/graj/music/sequencer.ts:191-227`); style and key changes are adopted on the bar line (`sequencer.ts:198-203`). Voices are a closed union `'pad' | 'bass' | 'comp' | 'kick' | 'hat'` (`sequencer.ts:11`) played by `playEvent`'s switch (`src/graj/audio/voices.ts:177`) with a per-voice gain table (`voices.ts:32`). There is no melodic lead voice.
- The engine schedules each step's events with a lookahead and reports chord changes through `onChord` (`src/graj/audio/engine.ts:80-86`, `:123`); the session turns that into `GrajState.chord` and `hint` (`src/graj/session.ts:156`).
- The microphone counter hears the speaker: `music/level.test.ts` holds every style, in all 12 keys, to "no silent step and loudest/quietest <= 2" because the heard gate (`src/played-minutes/heard.ts`) needs a backing level that stays within about 6 dB. A phrase voice that adds level only in some bars could be heard as the player; the master plan review names this risk ("czy mikrofon nie uznaje podkładu za ucznia", `context/discovery/wizja-2/przeglad-master-planu-v0.1.md:18`).
- Which notes fit a chord already exists as data: `SCALES` per chord quality (`src/graj/hints/scales.ts:9`), chord tones and pentatonic-style scales as semitone offsets from the root.
- The stored play session is `{ ..., withBacking, instrument }` (`session.ts:190`, `src/played-minutes/playSessionStore.ts:21`); nothing in this slice needs a new field.
- `GrajState` is faked by hand in `src/graj/GrajScreen.test.tsx:9-20` and the engine in `src/graj/session.test.ts:43-52`, so a new state field and a new engine method mean touching both fakes.
- The practice log (`src/practice/`), the start screen (`src/start/`) and the `?spike=nuty` prototype are separate trees; nothing here touches them.

## Desired End State
On the Graj screen, while the backing plays, a button "Zagraj odpowiedź" turns the game on. From the next bar line the app plays a short phrase (3-5 notes, a clear lead sound above the backing, made of notes that fit the chord) while the screen says "Posłuchaj…", then leaves the next bar to the player while the screen says "Twoja kolej! Odpowiedz po swojemu", and so on, a new phrase each time. The backing (style, tempo, key controls, chord name and the note hints) keeps working throughout. A short line says there are no good or bad answers. "Koniec zabawy" turns the game off from the next bar line; Stop ends the session exactly as before. The screen never shows any reaction to what the player played.

### Key discoveries
- The bar line is the natural turn boundary: the sequencer already adopts changes there, so the game is one more piece of state adopted at `barStart`, and the chord-change pattern of the engine (`engine.ts:83-86`) is the pattern for reporting the turn.
- The level budget, not the music, is the hard constraint: the call bar must not stand out from the answer bar by more than the existing 2x bound, or the counter may count the app's phrase as the player.

## What we're NOT doing
- No listening to the answer: no pitch detection, no comparison, no "well done", no score, points, streaks or counts of answers (ADR 0002, slice risk, owner direction).
- No new field in the stored play session, no change to the minutes counter, the heard gate or its constants, no snapshot (S-04).
- No display of the phrase's notes (the answer is free; the existing hint panel already shows what fits), no recording of the answer (S-06).
- No new pieces, styles or chord qualities, no change to the start screen, the practice log or the spike.
- No new dependency, no network, no sample files.

## Implementation Approach
- **Phrase generator (new, pure):** `src/graj/answer/phrase.ts` builds one bar's phrase for a given sequence config and bar start step: a rhythm picked from a small data list of one-bar rhythms (in eighth steps, 3-5 onsets, at least one rest, never a note on every step) and, for each onset, a pitch from the chord sounding at that step (`chordAt`) and its `SCALES` entry, ending on a chord tone, placed in a fixed lead window above the pad voicing (about MIDI 67-79). Randomness comes from an injected `random: () => number` so tests are deterministic; consecutive phrases should differ.
- **Sequencer game layer:** the sequencer gains `setGame(on)`, adopted at the next bar line like style and key. While on, bars alternate call/answer starting with a call bar; on a call bar's first step the phrase for the bar is generated and its events are emitted on their steps as a new voice `'lead'`. `StepResult` gains `turn: 'call' | 'answer' | null` (null when the game is off). The pure helpers `stepEvents`/`soundingAt` get a game-aware variant (or option) so the level test can measure the game.
- **Level discipline:** the lead voice gets a gain entry and a sound in `voices.ts` (a clear but soft plucked/sine tone, released like every other voice). Its velocities are chosen so that, with the game on, the level test still holds (no silent step, loudest/quietest <= 2, all styles, all 12 keys, call and answer bars together); if needed the call bar trims the comp, never the master gain (which stays fixed, `engine.ts` header).
- **Engine and session:** the engine reports turn changes through `onTurn(cb)` (same shape as `onChord`) and forwards `setGame`. The session adds `GrajState.game: { on: boolean; turn: 'call' | 'answer' | null }` and `setGame(on)`; the end path, minutes and saved record are unchanged.
- **Screen and copy:** a toggle button under the chord/hint area while playing, a large `role="status"` line with the turn text, one line "Nie ma dobrych ani złych odpowiedzi". All copy Polish in `copy.ts`; a copy test forbids judging words (dobrze, źle, brawo, błąd, punkt, wynik, poprawn).

Alternatives rejected: a separate game screen without the backing (PRD v2 places the game in the Graj entry, and the backing gives the answer its harmony and keeps minutes counting); waiting for the player's answer by listening to the microphone (needs recognition, and any "heard/not heard" reaction is a judgement the slice risk forbids); showing the phrase as notes to copy (turns the answer into an exercise with a right answer); generating phrases ahead of time as fixed data (fixed phrases repeat after a few rounds; generation from `SCALES` follows key and chord changes for free).

## Increments
| # | Name | Phases | Depends on | User-visible | Status | PR |
|---|---|---|---|---|---|---|
| 1 | "Play an answer" game in Graj | 1-3 | — | yes | in-progress | — |

## Phase 1: Phrase generator, game layer and lead voice
### Overview
The pure core and the sound: phrases, call/answer alternation in the sequencer, the lead voice, and the level discipline with the game on.

### Required changes
#### 1. Phrase generator
- **File**: `src/graj/answer/phrase.ts`, `src/graj/answer/rhythms.ts`, `src/graj/answer/phrase.test.ts`
- **Goal**: One bar's phrase as note events, made of notes that fit the chord at each onset, deterministic for a given `random`.
- **Contract**: `phraseForBar(config: SequenceConfig, barStartStep: number, random: () => number): Map<number, NoteEvent[]>` (step in bar -> lead events), or an equivalent pure shape; every event has `voice: 'lead'`, a MIDI note in the lead window, a pitch class among the chord tones or `SCALES` notes of the chord sounding at its step, and the last note is a chord tone; rhythms are data in `rhythms.ts`, one per line.

#### 2. Sequencer game layer
- **File**: `src/graj/music/sequencer.ts`, `src/graj/music/sequencer.test.ts`
- **Goal**: `setGame(on)` adopted on the bar line; alternating call/answer bars starting with a call; lead events only in call bars; `turn` on every step.
- **Contract**: `Voice` gains `'lead'`; `StepResult.turn: 'call' | 'answer' | null`; `Sequencer.setGame(on: boolean)`; `Sequencer.pending()` unchanged in shape (the game flag is reported by the engine/session, not in `Settings`); `createSequencer` accepts an optional `random` (default `Math.random`). With the game off the step output is identical to today's.

#### 3. Lead voice and level test
- **File**: `src/graj/audio/voices.ts`, `src/graj/music/level.test.ts`
- **Goal**: A lead sound the player can follow, inside the level budget.
- **Contract**: `playEvent` handles `'lead'`; nodes are released when they end; the master gain is untouched. The level test gains a game-on case per style and key covering a full call+answer cycle.

### Success criteria
#### Automated
- `pnpm exec vitest run src/graj/answer src/graj/music` passes: phrase notes fit the chord at their step for all 12 keys and all three qualities, the last note is a chord tone, notes stay in the lead window, two consecutive phrases differ for a seeded `random`, game adopted on the bar line, call/answer alternation starting with a call, no lead events in answer bars or with the game off, game-off output identical to before
- Level test with the game on: no silent step and loudest/quietest <= 2 for every style in all 12 keys over a call+answer cycle
- `pnpm lint && pnpm typecheck` passes
#### Manual
- On a phone speaker the phrase is clearly audible above the backing without being harsh

## Phase 2: Engine, session state and screen
### Overview
Report the turn, hold the game state in the session and show it on the Graj screen.

### Required changes
#### 1. Engine
- **File**: `src/graj/audio/engine.ts`, `src/graj/audio/engine.test.ts`
- **Goal**: Forward `setGame` to the sequencer and report turn changes as the scheduler reaches them.
- **Contract**: `BackingEngine.setGame(on: boolean)`; `BackingEngine.onTurn(cb: (turn: 'call' | 'answer' | null) => void): () => void`, called on change only (and with the current value on subscribe once started), like `onChord`.

#### 2. Session
- **File**: `src/graj/session.ts`, `src/graj/session.test.ts`
- **Goal**: `GrajState.game: { on: boolean; turn: 'call' | 'answer' | null }` (`{ on: false, turn: null }` at start), `GrajSession.setGame(on)`; the engine fake in the test gains `setGame` and `onTurn`.
- **Contract**: the end path, minutes, microphone handling and the saved record are unchanged; after the end, `setGame` does nothing.

#### 3. Copy and screen
- **File**: `src/graj/copy.ts`, `src/graj/GrajScreen.tsx`, `src/graj/GrajScreen.test.tsx`, `src/graj/copy.test.ts`
- **Goal**: While playing, a button "Zagraj odpowiedź" / "Koniec zabawy" (`aria-pressed`), and when the game is on a large status line: "Posłuchaj…" before the first call and during a call, "Twoja kolej! Odpowiedz po swojemu" during an answer, plus "Nie ma dobrych ani złych odpowiedzi". Touch-friendly and readable like the rest of the screen; not shown in the ended view. The fake `GrajState` of the screen test gains `game`.
- **Contract**: test id `answer-turn` on the turn line; the hint panel, style/tempo/key controls and Stop stay where they are and keep working; the copy test fails if any game text contains a judging word (dobrze, źle, brawo, błąd, punkt, wynik, poprawn).

### Success criteria
#### Automated
- `pnpm exec vitest run src/graj` passes: engine (`onTurn` fires on change only, `setGame` reaches the sequencer), session (game state follows `setGame` and turn changes, Stop with the game on saves the same record as without it), screen (toggle on/off, turn texts, no game UI after Stop or with the game off), copy (no judging words)
- `pnpm lint && pnpm typecheck` passes
#### Manual
- On a 360 px wide phone the game button and the turn line fit without pushing Stop off the first screen height

## Phase 3: End-to-end check and docs
### Overview
Prove the game in the real app and say where its data lives.

### Required changes
#### 1. e2e
- **File**: `e2e/graj.spec.ts`
- **Goal**: A new test: choose an instrument, tap "Zagraj odpowiedź", see "Posłuchaj" and then "Twoja kolej" (each within a generous timeout of a few bars at the default tempo), see no judging text, tap "Koniec zabawy", tap Stop and get the usual end view. The existing tests pass unchanged.
- **Contract**: uses the spec's existing helpers and fake microphone.

#### 2. README
- **File**: `README.md`
- **Goal**: One sentence next to the repertoire and hints note: the phrase rhythms are data in `src/graj/answer/rhythms.ts` and the phrase notes come from the hint scales.
- **Contract**: prose only.

### Success criteria
#### Automated
- `pnpm test:e2e` passes (the new test, the other Graj specs, the practice-log specs and the `?spike=nuty` spec)
- `pnpm build` passes
- `pnpm test` passes
#### Manual
- With the game on and the player silent for a minute on a real phone, the played minutes do not grow from the app's own phrases
- A child (or a teacher) plays a few rounds and the alternation feels like a musical conversation, not a test

## Testing Strategy
Vitest for the pure phrase generator and the sequencer's game layer (seeded `random`, all keys and qualities), the extended level test as the guard for the microphone counter, engine/session/screen tests with the existing fakes; Playwright for one flow through the real UI. The minutes counter and its specs are untouched and stay the regression net.

## Performance Notes
One phrase per two bars, generated at a bar line from a few numbers; the engine schedules at most a handful of extra short-lived nodes per call bar. No effect on the lookahead budget.

## References
- Roadmap slice S-03 and Backlog Handoff row (`context/foundation/roadmap.md:125-134`, `:355`); PRD v2 FR-011 and US-02 (`context/prd/prd-v2.md:84`, `:169`); master plan v0.2 (`context/discovery/wizja-2/master-plan-v0.2.md:61`)
- ADR 0002 (no gamification); S-01 and S-02 plans (`context/archive/2026-12-07-graj-z-podkladem/plan.md`, `context/archive/2026-12-07-podpowiedz-dzwiekow-do-akordu/plan.md`)
- `src/graj/music/sequencer.ts:11,167-227`, `src/graj/music/level.test.ts`, `src/graj/audio/engine.ts:80-86,123`, `src/graj/audio/voices.ts:32,177`, `src/graj/session.ts:36,156,190`, `src/graj/hints/scales.ts:9`, `src/graj/GrajScreen.tsx:244,298`

## Progress

### Phase 1: Phrase generator, game layer and lead voice
#### Automated
- [x] 1.1 `pnpm exec vitest run src/graj/answer src/graj/music` passes: phrase notes fit the chord at their step for all 12 keys and all three qualities, the last note is a chord tone, notes stay in the lead window, two consecutive phrases differ for a seeded `random`, game adopted on the bar line, call/answer alternation starting with a call, no lead events in answer bars or with the game off, game-off output identical to before — 09b0208
- [x] 1.2 Level test with the game on: no silent step and loudest/quietest <= 2 for every style in all 12 keys over a call+answer cycle — 09b0208
- [x] 1.3 `pnpm lint && pnpm typecheck` passes — 09b0208
#### Manual
- [ ] 1.4 On a phone speaker the phrase is clearly audible above the backing without being harsh

### Phase 2: Engine, session state and screen
#### Automated
- [x] 2.1 `pnpm exec vitest run src/graj` passes: engine (`onTurn` fires on change only, `setGame` reaches the sequencer), session (game state follows `setGame` and turn changes, Stop with the game on saves the same record as without it), screen (toggle on/off, turn texts, no game UI after Stop or with the game off), copy (no judging words) — 9280645
- [x] 2.2 `pnpm lint && pnpm typecheck` passes — 9280645
#### Manual
- [ ] 2.3 On a 360 px wide phone the game button and the turn line fit without pushing Stop off the first screen height

### Phase 3: End-to-end check and docs
#### Automated
- [x] 3.1 `pnpm test:e2e` passes (the new test, the other Graj specs, the practice-log specs and the `?spike=nuty` spec) — 9394815
- [x] 3.2 `pnpm build` passes — 9394815
- [x] 3.3 `pnpm test` passes — 9394815
#### Manual
- [ ] 3.4 With the game on and the player silent for a minute on a real phone, the played minutes do not grow from the app's own phrases
- [ ] 3.5 A child (or a teacher) plays a few rounds and the alternation feels like a musical conversation, not a test
