# Migawka po graniu — Implementation Plan

## Overview
Right after a Graj session the player sees a snapshot computed by rules on the phone: minutes played, tempo, notes and scale used (one-note-at-a-time instruments only; chord and unlisted instruments get minutes and tempo), what changed since the last snapshot of the same instrument, and one suggestion. When the note recognition is not sure enough the snapshot says so instead of guessing. The snapshot is stored as structured numbers inside the session record, so S-05 (weekly report) can be built from stored snapshots and the model version of F2 (S-10, not built) could later rewrite the same numbers in words. This is version 2 of test F2.

## Current State Analysis
- A Graj session ends through one path: `src/graj/session.ts:163-187` stops the engine and the listener, then saves one `PlaySession` with `withBacking` and `instrument` (`:186`). Nothing is computed from the playing beyond `playedMs` and `totalMs`.
- The F-01 listener polls every 20 ms and feeds `counter.push({timeMs, hz, clarity, levelDb})` (`src/played-minutes/listener.ts:155-166`); the frame and the `heard` verdict are not exposed. `startListening` takes `Partial<ListenerDeps>` (`:113`), so an extra optional dependency is additive.
- `heard` accepts a frame 12 dB above a tracked floor, either pitched (clarity 0.5) or steadily loud (`src/played-minutes/heard.ts:92-113`); in Graj the backing is already in the floor (`session.ts:1-14`).
- The spike's pure `segment(frames, options)` turns pitch frames into note events (`midi`, `durationMs`, `frames`, `suspectOctave`, `pitchSpreadCents`; clarity >= 0.9, level >= -50 dB, `src/spike-nuty/logic/segment.ts:30-37,181`). `src/spike-nuty` is already imported from production code (`listener.ts:10`), so reusing it is consistent. It is only imported, never edited.
- `PlaySession` has optional fields and `validate` checks named fields only (`src/played-minutes/playSessionStore.ts:12-24,54-61`); one `put` saves the record (`:80`). Store `playSessions` has a `byDay` index (migration v6, `src/storage/migrations.ts`). Fakes of `PlaySessionStore` exist in `src/graj/session.test.ts`, `src/graj/GrajScreen.test.tsx` and `src/played-minutes/PlayedMinutesCard.test.tsx`.
- Tempo, style and key change live during a session (`session.ts:236-247`); the session keeps only the last requested `settings`. Instrument is a free string; presets are Pianino, Gitara, Skrzypce, Flet, Perkusja, Ukulele, Wiolonczela, Trąbka and "Inny" is stored as `Inny` (`src/profile/instruments.ts:11-20`, `src/graj/instruments.ts:11-13`).
- Key names are Polish ("C-dur", "Des-dur", "H-dur"); the root-name table is private (`src/graj/music/theory.ts:25,77`).
- The ended view shows the saved message, retry and the two buttons (`src/graj/GrajScreen.tsx:248-272`). The e2e fake microphone is one second of silence then a steady 440 Hz tone (`e2e/graj.spec.ts:7-9`).
- Assumption verified by the plan, not by code: the heard gate cannot tell a loud backing pitch from the player when both sound at once. The design caps that risk with uncertainty rules and treats T2 as the ship gate for the notes section.

## Desired End State
After Skończ in Graj, below the saved-minutes line, a large-type snapshot card shows: "Migawka", the marker "Napisane przez program na Twoim telefonie", Zagrane (minutes), Tempo, Dźwięki (and Skala) or the sentence that notes were not described, Co się zmieniło, and one Na następny raz suggestion. It keeps the screen awake while shown. No colour carries meaning, no sentence grades the playing. The record in IndexedDB carries `snapshot` (v 1) next to `withBacking` and `instrument`. The practice log, the played-minutes card and `?spike=nuty` behave as before.

### Key discoveries
- Optional fields on `PlaySession` need no migration and the existing `byDay` range query returns minutes and snapshots together (`playSessionStore.ts:66-75`): S-05 reads a week with one call.
- The note collector must not store frames for the whole session (F-01 keeps constant memory, `counter.ts:1-7`); it flushes one phrase at a time into aggregates.
- Texts are rendered at display time from stored facts, so wording can change (and a model can rewrite it later, ADR 0005) without touching stored data.

## What we're NOT doing
- No model, no network, no server; the snapshot never leaves the phone (ADR 0005).
- No weekly report (S-05), no model-written snapshot (S-10), no history screen of snapshots, no snapshot for the practice-log card or for sessions without Graj.
- No per-instrument written pitch or transposition (S-02, ADR 0007): notes are named at sounding pitch, as the key names on the Graj screen are.
- No retuning of the F-01 heard gate, no change to `src/spike-nuty/**`, no schema version change, no new dependency.
- No grading of right or wrong notes, no streaks, scores or ranking (ADR 0002).
- No recognition of several notes at once (chord instruments).

## Implementation Approach
A new domain folder `src/snapshot/` holds pure logic (collector, scale, uncertainty, tempo, change, suggestion, builder, Polish copy) and one small component; `src/graj/session.ts` wires it in at the single end path; `src/played-minutes` gets one optional listener hook and one optional record field plus a lookup. Chosen over a second object store (migration v7, a second write, a partial-failure state, no rollback text) and over a snapshot rendered as stored text (S-05 and a model need numbers). Note frames are fed only from frames the heard gate accepted and passed through the spike segmenter, which applies its own clarity bar, so quiet backing never becomes notes; a session is called described only when the evidence is enough, otherwise it is called uncertain in the program's words ("nie rozpoznałem"), never as the player's fault.

## Increments
| # | Name | Phases | Depends on | User-visible | Status | PR |
|---|---|---|---|---|---|---|
| 1 | Snapshot after a Graj session | 1-4 | — | yes | in-progress | — |

## Critical Implementation Details
- **Frame gating.** `NoteCollector.push(frame, heard)`: a frame with `heard === false` enters the buffer as an unvoiced frame (`hz: null`) so the segmenter sees dropouts; a heard frame enters as is and the segmenter's own clarity bar (0.9) rejects the low-clarity "steady loud" frames. The buffer is segmented and folded into aggregates when a run of not-heard frames lasts at least `FLUSH_GAP_MS` (500 ms) or the buffer spans `MAX_BUFFER_MS` (30 s); a flush that yields at least one kept event counts as one phrase. `finish()` flushes the rest.
- **Aggregates kept** (`NoteSummary`): `eventCount`, `phraseCount`, `notedMs` (sum of kept event durations), `pitchClassMs` (12 numbers, sounding pitch, C = 0), `lowMidi`, `highMidi` (or `null`), `octaveSuspectEvents`, `octaveSuspectFrames`, `keptFrames`, `unstableEvents`. An event is dropped as unstable when `pitchSpreadCents` > 60; it counts only in `unstableEvents`.
- **Uncertainty (`describeNotes(summary, playedMs)`)**, all constants in `src/snapshot/recognition.ts` (guesses, retuned by T2): `too-few-notes` when `eventCount` < 12 or `phraseCount` < 3; else `unclear-signal` when `notedMs / playedMs` < 0.35, or octave-suspect events/frames share of the kept events/frames > 0.25, or unstable events are more than half of all events; otherwise described. A pitch class is "used" when it carries >= 3% of `notedMs`.
- **Scale.** Named only for a described status, with >= 5 used pitch classes, one major scale holding >= 85% of `notedMs`, and that scale beating the runner-up by >= 5 points of `notedMs`. Stored as `{tonic, fit}`; shown as "C-dur (a-moll)" because relative keys share notes. Otherwise `scale: null` and the card says nothing about a scale.
- **Tempo.** The session records time spent at each requested BPM (`TempoTrail`): `mainBpm` is the BPM with most time, `minBpm`/`maxBpm` span the BPMs held >= 5 s (the main one at least).
- **Order inside `end()`.** Minutes are saved exactly as today; the snapshot is built before the single `put`. A throw while building, or a failed previous-session lookup, never blocks the save: the record is then saved without `snapshot`, or without the comparison. A failed save keeps the snapshot on screen with the retry button, and the retry saves the same record.
- **Suggestion rules, first match wins:** notes `uncertain` → `closer-to-phone`; `playedMs` < 2 min → `play-longer`; notes described, a scale named and some scale note unused → `add-scale-note` (the first unused scale note counted from the tonic); a previous snapshot exists with the same `mainBpm` → `other-tempo`; otherwise `other-style`. All are invitations; none names a right or wrong.
- **Change facts** (only with a previous snapshot of the same instrument; the previous session is the last one by `startedAt` with `snapshot.v === 1`): `playedMsDelta`, `tempoDeltaBpm` (main BPM), and when both sides are described `newPitchClasses` (used now, not used before) and `rangeDeltaSemitones`. Shown: minutes when |delta| >= 60 s, tempo when not 0, up to three new notes, range when |delta| >= 3 semitones; if nothing qualifies "Podobnie jak ostatnio"; with no previous "To pierwsza migawka".
- **Copy discipline.** Only counts, names and ranges ("najczęściej E, G, A"); uncertainty is phrased as the program's limit. A test generates the texts for a grid of snapshots and fails on judging words (for example "źle", "błąd", "fałsz", "dobrze", "świetnie", "popraw") and on colour words.

## Phase 1: Notes from the microphone frames
### Overview
Pure logic that turns heard frames into a described or uncertain notes part, plus which instruments are described. No wiring yet.

### Required changes
#### 1. Shared types
- **File**: `src/snapshot/types.ts`
- **Goal**: One place for the stored shape, imported type-only by the store so the domains stay acyclic.
- **Contract**: `Snapshot { v: 1; tempo: {mainBpm, minBpm, maxBpm}; notes: NotesPart; change: Change | null; suggestion: Suggestion }`; `NotesPart` is `{status:'described', noteCount, pitchClasses:[{pc, share}] (used, by share desc, share rounded to 0.01), lowMidi, highMidi, scale:{tonic, fit}|null}` or `{status:'uncertain', reason:'too-few-notes'|'unclear-signal'}` or `{status:'minutes-only'}`; `Change {sinceStartedAt, playedMsDelta, tempoDeltaBpm, newPitchClasses, rangeDeltaSemitones|null}`; `Suggestion {id:'closer-to-phone'|'play-longer'|'add-scale-note'|'other-tempo'|'other-style', pc?, bpm?}`. JSON-safe only; no text.
#### 2. Recognition constants
- **File**: `src/snapshot/recognition.ts`
- **Goal**: Every threshold of Critical Implementation Details in one file with a comment that they are guesses until T2.
- **Contract**: named exported constants (`MIN_EVENTS`, `MIN_PHRASES`, `MIN_NOTED_SHARE`, `MAX_OCTAVE_SUSPECT_SHARE`, `MAX_UNSTABLE_SHARE`, `MAX_PITCH_SPREAD_CENTS`, `USED_PITCH_CLASS_SHARE`, `SCALE_MIN_PITCH_CLASSES`, `SCALE_MIN_FIT`, `SCALE_MARGIN`, `FLUSH_GAP_MS`, `MAX_BUFFER_MS`).
#### 3. Note collector
- **File**: `src/snapshot/noteCollector.ts` (+ `noteCollector.test.ts`)
- **Goal**: Streaming collector with bounded memory that reuses the spike `segment`.
- **Contract**: `createNoteCollector(options?) → { push(frame: HeardFrame, heard: boolean): void; finish(): NoteSummary }`; `finish` is idempotent; behaviour per Critical Implementation Details.
#### 4. Scale and uncertainty
- **File**: `src/snapshot/scale.ts`, `src/snapshot/describeNotes.ts` (+ tests)
- **Goal**: Name a scale only when unique and clear; decide described vs uncertain.
- **Contract**: `bestScale(pitchClassMs) → {tonic, fit} | null`; `describeNotes(summary: NoteSummary, playedMs: number) → NotesPart` (never returns `minutes-only`).
#### 5. Which instruments get notes
- **File**: `src/snapshot/instruments.ts` (+ test)
- **Goal**: One data table that T2 can reorder or shrink.
- **Contract**: `describesNotes(instrumentName: string): boolean`, true for Skrzypce, Flet, Wiolonczela, Trąbka and a short alias list (klarnet, saksofon, altówka, puzon, obój, fagot, róg, śpiew, głos, harmonijka), matched case-insensitively on the trimmed name or a word of it; false for Pianino, Gitara, Ukulele, Perkusja, `Inny`, empty and unknown names.
#### 6. Note names
- **File**: `src/graj/music/theory.ts` (+ `theory.test.ts`)
- **Goal**: Reuse the app's Polish root names for pitch classes and MIDI notes in the snapshot.
- **Contract**: add `pitchClassName(pc: number): string` ("C", "Des", ... "H") and `midiNoteName(midi: number): string` (name plus scientific octave, `floor(midi/12) - 1`); existing exports unchanged.

### Success criteria
#### Automated
- `pnpm vitest run src/snapshot/noteCollector.test.ts src/snapshot/scale.test.ts src/snapshot/describeNotes.test.ts src/snapshot/instruments.test.ts src/graj/music/theory.test.ts` passes, covering: backing-only frames never produce notes; phrase flushing and bounded buffer; unstable and octave-jumping events dropped or flagged; too-few-notes, unclear-signal and described outcomes at each threshold; a unique clear scale, a tie, a chromatic run and fewer than 5 used pitch classes giving `null`
- `pnpm typecheck && pnpm lint` pass

## Phase 2: Snapshot assembly and wording
### Overview
Pure assembly of the full snapshot from a session's facts, and the Polish text rendered from it.

### Required changes
#### 1. Tempo trail
- **File**: `src/snapshot/tempo.ts` (+ test)
- **Goal**: Time spent at each BPM during a session with live tempo changes.
- **Contract**: `createTempoTrail(startMs: number, bpm: number) → { change(bpm: number, atMs: number): void; summary(endMs: number): {mainBpm, minBpm, maxBpm} }`.
#### 2. Change and suggestion
- **File**: `src/snapshot/change.ts`, `src/snapshot/suggestion.ts` (+ tests)
- **Goal**: Facts about what differs from the previous snapshot; the one rule-picked suggestion.
- **Contract**: `compareWithPrevious(current: {playedMs, tempo, notes, startedAt}, previous: {startedAt, playedMs, snapshot: Snapshot} | null) → Change | null`; `pickSuggestion(input: {playedMs, notes, tempo, previousTempoMainBpm: number | null}) → Suggestion`, rules in Critical Implementation Details.
#### 3. Builder
- **File**: `src/snapshot/buildSnapshot.ts` (+ test)
- **Goal**: One function from session facts to `Snapshot`.
- **Contract**: `buildSnapshot({instrument, playedMs, startedAt, tempo, noteSummary: NoteSummary | null, previous}) → Snapshot`; notes part is `minutes-only` when `!describesNotes(instrument)` or `noteSummary` is null, else `describeNotes(...)`.
#### 4. Wording
- **File**: `src/snapshot/copy.ts` (+ `copy.test.ts`), `src/snapshot/index.ts`
- **Goal**: Polish text per row from a stored snapshot; nothing graded, nothing coloured.
- **Contract**: `snapshotRows(snapshot: Snapshot, playedMs: number) → { title, programNote, rows: {label, value}[], suggestion: {label, text} }` with labels Zagrane, Tempo, Dźwięki, Skala (only when named), Co się zmieniło, and the suggestion label Na następny raz; Polish plural helper for półton and the minute words reused from `src/played-minutes/copy.ts`; `index.ts` exports the public surface.

### Success criteria
#### Automated
- `pnpm vitest run src/snapshot` passes, covering: tempo trail with several changes and short blips; change facts with and without a previous snapshot, with a described and an uncertain side; each suggestion rule and their order; builder for a chord instrument, an uncertain and a described session; the copy test over a grid of snapshots finds no judging or colour words and always contains the program marker
- `pnpm typecheck && pnpm lint` pass

## Phase 3: Wiring into the session and the store
### Overview
Feed frames from the listener, build the snapshot at the end of a Graj session, store it with the session and read the previous one.

### Required changes
#### 1. Listener hook
- **File**: `src/played-minutes/listener.ts` (+ `listener.test.ts`)
- **Goal**: Expose each polled frame with the heard verdict, additively.
- **Contract**: optional `ListenerDeps.onFrame?: (frame: HeardFrame, heard: boolean) => void`, called once per poll after `counter.push`; not called after finalize; existing behaviour and exports unchanged.
#### 2. Record field and lookup
- **File**: `src/played-minutes/playSessionStore.ts` (+ `playSessionStore.test.ts`), `src/played-minutes/index.ts`
- **Goal**: Store the snapshot with the session and find the previous one; no migration.
- **Contract**: `PlaySession.snapshot?: Snapshot` (type imported from `src/snapshot/types.ts`); `PlaySessionStore.previousSnapshotSession(instrument: string, beforeStartedAt: string): Promise<PlaySession | null>` walks `byDay` backwards and returns the first record with the same `instrument`, `startedAt` before the given time and `snapshot?.v === 1`; records without the field, with another version or another instrument are skipped; `validate` unchanged.
#### 3. Session
- **File**: `src/graj/session.ts` (+ `session.test.ts`)
- **Goal**: Collect, build and save at the one end path; never lose the minutes.
- **Contract**: `GrajDeps.now?: () => number` (default `Date.now`); `GrajState.snapshot: Snapshot | null`; the listener starts with `onFrame` feeding a per-session collector; `setTempo` updates the tempo trail; in `end()` after the listener stops, with `playedMs > 0`: look up the previous session, build the snapshot, set `state.snapshot`, then save the record with `snapshot`; failures degrade as in Critical Implementation Details; `no-playing` produces no snapshot; `retrySave` saves the same record.
#### 4. Test fakes
- **File**: `src/graj/GrajScreen.test.tsx`, `src/played-minutes/PlayedMinutesCard.test.tsx`
- **Goal**: Keep existing fakes valid for the extended store interface.
- **Contract**: fakes implement `previousSnapshotSession` (returns `null`); no assertion changes.

### Success criteria
#### Automated
- `pnpm vitest run src/played-minutes src/graj` passes, covering: `onFrame` per poll and silence after stop; snapshot field round-trip and unchanged records without it; the lookup (same instrument, older only, skips no-snapshot and other versions, newest wins); session ends with a snapshot, with a failing lookup, with a throwing builder, with a failed save and retry, and with no playing
- `pnpm test` passes in full
- `pnpm typecheck && pnpm lint` pass

## Phase 4: Snapshot card, end-to-end check and docs
### Overview
Show the snapshot on the ended Graj screen, readable from a music stand, and prove it in the browser.

### Required changes
#### 1. Card
- **File**: `src/snapshot/SnapshotCard.tsx` (+ `SnapshotCard.test.tsx`), `src/snapshot/keepScreenOn.ts`
- **Goal**: Large, high-contrast, text-only card; no colour meaning; screen stays on while shown.
- **Contract**: `<SnapshotCard snapshot playedMs />` renders `snapshotRows` as a labelled list (`role="region"`, `aria-label` "Migawka"), values at 30 px or larger and labels at 20 px or larger on the screen's existing dark-blue background with white text, the program note visible; `keepScreenOn(): () => void` requests the screen wake lock best-effort and returns the release function (no-op when unsupported or refused), called from an effect and released on unmount.
#### 2. Graj screen
- **File**: `src/graj/GrajScreen.tsx` (+ `GrajScreen.test.tsx`)
- **Goal**: Show the card in the ended view when `view.snapshot` is set, between the saved message and the buttons; layout widened from `max-w-sm` only as far as needed for the card.
- **Contract**: save-failed and retry behave as today with the card still shown; no card when there is no snapshot.
#### 3. End-to-end and docs
- **File**: `e2e/graj.spec.ts`, `README.md`
- **Goal**: Browser proof with the fake microphone; one README line.
- **Contract**: test "Gitara" session (steady tone, chord instrument): after Skończ the Migawka region shows the program note, Zagrane, Tempo (BPM) and the minutes-and-tempo-only sentence for notes; test "Flet" session (one steady note): the region shows that the notes were not recognised sure enough and the closer-to-phone suggestion; the existing tests of the file stay.

### Success criteria
#### Automated
- `pnpm vitest run src/snapshot src/graj` passes, covering: the card shows the program note, every row of a described, an uncertain and a minutes-only snapshot, and the wake lock request and release; the ended Graj screen shows the card, keeps the retry button on a failed save, and hides the card without a snapshot
- `pnpm test && pnpm lint && pnpm typecheck && pnpm build` pass
- `pnpm test:e2e` passes in full, including the two new snapshot tests, the practice-log specs and the `?spike=nuty` spec
#### Manual
- On a real phone propped on a music stand about a metre away, the snapshot can be read without holding the phone and the screen stays on for at least a minute
- Playing a one-note instrument along with the backing in a quiet room gives a notes line that matches what was played; with the phone far away or in noise the snapshot says it could not recognise (evidence for T2)
- In greyscale (or a colour-blindness simulation) nothing in the snapshot is lost

## Testing Strategy
Unit (Vitest, as everywhere in the repo): the pure logic with hand-built frames and sessions, including threshold edges; component tests with Testing Library; the store with `fake-indexeddb` (pattern of `playSessionStore.test.ts`). E2E (Playwright, Chromium fake microphone): two sessions proving the card appears with the real audio path. Real recognition quality is not provable here and belongs to T2; the Manual rows cover the phone.

## Performance Notes
The collector adds one array push per 20 ms poll and one segmentation per phrase; memory is bounded by `MAX_BUFFER_MS`. The previous-session lookup is one backward cursor walk, run once per session.

## Migration Notes
None. The `snapshot` field is optional on an existing store; an older build ignores it, a newer build treats a missing or unknown `v` as no snapshot. No rollback step is needed.

## References
- Roadmap slice S-04 and its Backlog Handoff row: `context/foundation/roadmap.md`
- PRD v2: `context/prd/prd-v2.md` (US-05, FR-006, readability and colour NFRs)
- ADR 0003, 0005, 0002, 0007: `context/discovery/decisions/`
- Tests: `context/discovery/tests/F2-snapshot-after-playing.md`, `T2-recognizing-notes-in-free-playing.md`
- Archived plans built on: `context/archive/2026-12-07-graj-z-podkladem/`, `context/archive/2026-12-06-zagrane-minuty-z-mikrofonu/`

## Progress

### Phase 1: Notes from the microphone frames
#### Automated
- [x] 1.1 `pnpm vitest run src/snapshot/noteCollector.test.ts src/snapshot/scale.test.ts src/snapshot/describeNotes.test.ts src/snapshot/instruments.test.ts src/graj/music/theory.test.ts` passes, covering: backing-only frames never produce notes; phrase flushing and bounded buffer; unstable and octave-jumping events dropped or flagged; too-few-notes, unclear-signal and described outcomes at each threshold; a unique clear scale, a tie, a chromatic run and fewer than 5 used pitch classes giving `null` — 41c8d16
- [x] 1.2 `pnpm typecheck && pnpm lint` pass — 41c8d16

### Phase 2: Snapshot assembly and wording
#### Automated
- [x] 2.1 `pnpm vitest run src/snapshot` passes, covering: tempo trail with several changes and short blips; change facts with and without a previous snapshot, with a described and an uncertain side; each suggestion rule and their order; builder for a chord instrument, an uncertain and a described session; the copy test over a grid of snapshots finds no judging or colour words and always contains the program marker — 0848737
- [x] 2.2 `pnpm typecheck && pnpm lint` pass — 0848737

### Phase 3: Wiring into the session and the store
#### Automated
- [x] 3.1 `pnpm vitest run src/played-minutes src/graj` passes, covering: `onFrame` per poll and silence after stop; snapshot field round-trip and unchanged records without it; the lookup (same instrument, older only, skips no-snapshot and other versions, newest wins); session ends with a snapshot, with a failing lookup, with a throwing builder, with a failed save and retry, and with no playing — 0dc6d73
- [x] 3.2 `pnpm test` passes in full — 0dc6d73
- [x] 3.3 `pnpm typecheck && pnpm lint` pass — 0dc6d73

### Phase 4: Snapshot card, end-to-end check and docs
#### Automated
- [x] 4.1 `pnpm vitest run src/snapshot src/graj` passes, covering: the card shows the program note, every row of a described, an uncertain and a minutes-only snapshot, and the wake lock request and release; the ended Graj screen shows the card, keeps the retry button on a failed save, and hides the card without a snapshot — 2d82ef0
- [x] 4.2 `pnpm test && pnpm lint && pnpm typecheck && pnpm build` pass — 2d82ef0
- [x] 4.3 `pnpm test:e2e` passes in full, including the two new snapshot tests, the practice-log specs and the `?spike=nuty` spec — 2d82ef0
#### Manual
- [ ] 4.4 On a real phone propped on a music stand about a metre away, the snapshot can be read without holding the phone and the screen stays on for at least a minute
- [ ] 4.5 Playing a one-note instrument along with the backing in a quiet room gives a notes line that matches what was played; with the phone far away or in noise the snapshot says it could not recognise (evidence for T2)
- [ ] 4.6 In greyscale (or a colour-blindness simulation) nothing in the snapshot is lost
