# Podpowiedź dźwięków do akordu — Implementation Plan

## Overview
While the backing track plays, the Graj screen shows which notes fit the current chord, written for the instrument the player chose (FR-003, US-02, ADR 0007). The notes come from small pure data (a transposition table per instrument, one scale per chord quality) and follow the chord and key live. They are suggestions only: the screen never says a note is wrong.

## Current State Analysis
Confirmed against the code of S-01 (branch `feat/graj-z-podkladem/1`):
- The player's instrument reaches the session only as a name string: `startGraj({ instrument })` (`src/graj/session.ts:117`, `GrajScreen.tsx:122`); the name is a preset label, a profile name, or `OTHER_NAME = 'Inny'` (`src/graj/instruments.ts:12-14`). Presets: Pianino, Gitara, Skrzypce, Flet, Perkusja, Ukulele, Wiolonczela, Trąbka (`src/profile/instruments.ts:7-16`).
- The engine reports the chord when its name changes (`src/graj/audio/engine.ts:83-86`) as `ChordInfo { degree, quality, name }` (`src/graj/music/sequencer.ts:31-35`). It does not carry the key, and the session keeps only `chord: chord.name` (`session.ts:152`). A key change lands on a bar line and always changes the chord name, so the existing "name changed" trigger also re-fires on key changes.
- `src/graj/music/theory.ts` has the sounding-pitch helpers (`rootPitchClass`, `chordPitchClasses`) and Polish names (`ROOT_NAMES`: C Des D Es E F Fis G As A B H; `keyName` gives "Des-dur"), all at concert pitch. There is no spelling, transposition or scale code anywhere in `src/graj/`.
- Chord qualities in data are `maj | min | dom7` (`src/graj/repertoire/types.ts:6`); the starter piece uses I and V7 only (`pieces.ts:13-28`).
- `GrajState` is rendered by `GrajScreen` and faked by hand in `GrajScreen.test.tsx:8-20` and `session.test.ts:34-44`, so a new state field means touching both fakes.
- The `?spike=nuty` spike and the practice log are separate trees (`src/spike-nuty/`, `src/practice/`); nothing here touches them.

## Desired End State
After the player taps an instrument, the screen shows, under the chord name, a panel "Dźwięki do tego akordu": the notes of the chord ("Najlepiej pasują") and a few further notes ("Pasują też"), spelled as written for the instrument (a trumpet player in C-dur sees D, Fis, A over a C chord, with the line "Zapis na trąbkę (strój B): D-dur"). The panel updates when the chord changes and when the key changes. A drummer sees a short line that there are no pitches and any rhythm fits; an unknown instrument gets concert pitch with a line saying so. The panel states that no note is wrong.

### Key discoveries
- Transposition is a constant semitone shift of everything (key, root, tones), so the written key is the sounding key shifted, and the written notes are that key's major scale and chord tones; spelling is then a matter of naming the notes of the written key (ADR 0007: spelling is why MIDI-style numbers are not enough).
- Names must stay Polish (`H` for B natural, `B` for B flat, `Es`, `As`, `Fis`) as in `theory.ts:25-26`.

## What we're NOT doing
- No staff notation, octaves, clefs or fingering charts (note names only; the sheet-music library is stage 3, FR-013).
- No MusicXML, no new dependency, no new schema, no change to the stored play session.
- No microphone check of the notes played, no marking of right or wrong, no gamification (ADR 0002, PRD v2).
- No new chord qualities or pieces, no change to audio, tempo/style/key controls, the start screen, the practice log or the spike.
- No per-instrument default key or tempo.

## Implementation Approach
New pure folder `src/graj/hints/`, no React and no Web Audio, in three data/logic files plus an index:
- `transpositions.ts`: table `instrument name -> { semitones, tuning? } | { unpitched: true }`, looked up case- and diacritic-insensitively. Written pitch = sounding + `semitones`. Starts with the presets (Pianino, Gitara, Skrzypce, Flet, Ukulele, Wiolonczela: 0; Trąbka: +2 "strój B"; Perkusja: unpitched) and common profile names (Klarnet +2, Saksofon sopranowy +2, Saksofon tenorowy +2 (octave dropped), Saksofon altowy +9 "strój Es", Róg +7 "strój F", Gitara basowa, Altówka, Kontrabas, Akordeon, Keyboard, Śpiew: 0). A name not in the table, including "Inny", is concert pitch and flagged `unknown` so the panel says so.
- `scales.ts`: `Record<ChordQuality, { tones, scale }>` as semitone offsets from the chord root: maj tones 0 4 7, scale major pentatonic 0 2 4 7 9; min tones 0 3 7, scale minor pentatonic 0 3 5 7 10; dom7 tones 0 4 7 10, scale 0 2 4 7 9 10. "Extras" are scale notes that are not chord tones. The Record is exhaustive over `ChordQuality`, so adding a quality fails the typecheck until it gets a scale.
- `spelling.ts`: names a pitch class in a written major key: scale notes get their letter-correct spelling (letters in order from the key's tonic, accidental from the pitch class), other notes use the key's flat or sharp set; Polish names. Written key tonic spellings come from one 12-entry table (same choice as `ROOT_NAMES`, at most six accidentals).
- `index.ts`: `chordHint(chord: ChordInfo, instrument: string)` returns a plain object: `{ kind: 'unpitched' }` or `{ kind: 'pitched', tones, extras, writtenKey, transposed, known, tuning }` (names, root first).

`ChordInfo` gains `key` (the sounding key it was built with), the session computes the hint where it already handles `onChord` and puts it in `GrajState.hint`, and `GrajScreen` renders it. Computing in the session keeps one source of the instrument; the screen stays presentational and its tests only need a `hint` in the fake state.

Alternatives rejected: a MusicXML/transposition library (ADR 0007 itself says its status needs a check, a table of ten entries needs none, and stage 3 can replace the table); hints derived in the component (instrument would be passed twice, harder to test); showing only the key's scale instead of per-chord scales (wrong as soon as a non-diatonic chord enters the data); showing notes at concert pitch with a transposition caption (puts the conversion on the player, which is what US-02 forbids).

## Increments
| # | Name | Phases | Depends on | User-visible | Status | PR |
|---|---|---|---|---|---|---|
| 1 | Note hints for the current chord | 1-3 | — | yes | in-progress | — |

## Phase 1: Hint logic and data
### Overview
The pure core: transposition table, scales, spelling, `chordHint`, and the key on `ChordInfo`.

### Required changes
#### 1. Transposition and scale data
- **File**: `src/graj/hints/transpositions.ts`, `src/graj/hints/scales.ts`
- **Goal**: One place per kind of data, each entry documented in a line, so adding an instrument or a chord quality is a data edit.
- **Contract**: `findTransposition(name): { kind: 'pitched'; semitones: number; tuning?: string; known: boolean } | { kind: 'unpitched' }` (unknown name returns `known: false`, `semitones: 0`); `SCALES: Record<ChordQuality, { tones: readonly number[]; scale: readonly number[] }>`.

#### 2. Spelling
- **File**: `src/graj/hints/spelling.ts`
- **Goal**: Polish note names for a pitch class inside a written major key, letter-correct for scale notes.
- **Contract**: `spellNote(pitchClass, writtenKeyPitchClass): string`; `writtenKeyName(pitchClass): string` ("D-dur", same names as `keyName` in `theory.ts:77-79`).

#### 3. chordHint and ChordInfo.key
- **File**: `src/graj/hints/index.ts`, `src/graj/music/sequencer.ts`
- **Goal**: Turn (chord, key, instrument) into the written notes; `ChordInfo` carries `key` so the hint needs no other input (`chordAt` at `sequencer.ts:73-80` adds `key: config.key`).
- **Contract**: `chordHint(chord: ChordInfo, instrument: string): ChordHint` as in Implementation Approach; pure and total (never throws, an out-of-range degree or key is clamped as `theory.ts` already does). Expected cases for the unit tests: Pianino, key C, chord C: tones C E G, extras D A; Trąbka, key C, chord C: tones D Fis A, extras E H, written key D-dur; Trąbka, key C, chord G7 (degree 5, dom7): tones A Cis E G; Saksofon altowy, key C, chord C: tones A Cis E, written key A-dur; Pianino, key 1 (Des-dur), chord degree 5 dom7: As C Es Ges; Perkusja: unpitched; "Inny": concert pitch, `known: false`.

### Success criteria
#### Automated
- `pnpm exec vitest run src/graj/hints src/graj/music` passes: the cases above, a table test that every transposition entry gives `writtenRoot = (soundingRoot + semitones) mod 12` for all 12 keys, and every key and quality yields tones that are the chord's own pitch classes in the written key
- Every written spelling of a diatonic chord uses each letter at most once per chord (no "Fis" and "Ges" in one chord) for all 12 keys, all instruments of the table and all three qualities
- `pnpm lint && pnpm typecheck` passes
#### Manual
- A trumpet or clarinet player (or a teacher) agrees the written notes in the cases above are the notes they would read

## Phase 2: Session state and screen panel
### Overview
Compute the hint on every chord event and show it on the Graj screen.

### Required changes
#### 1. Session
- **File**: `src/graj/session.ts`, `src/graj/session.test.ts`
- **Goal**: `GrajState.hint: ChordHint | null` (null before the first chord), set in the existing `onChord` handler together with `chord` using the session's instrument; update the engine fake in the test to pass full `ChordInfo`.
- **Contract**: the hint follows chord changes and key changes; nothing else about the session (end path, minutes, store record) changes.

#### 2. Copy and panel
- **File**: `src/graj/copy.ts`, `src/graj/GrajScreen.tsx`, `src/graj/GrajScreen.test.tsx`
- **Goal**: A panel under the chord name, only while playing (not in the ended view): heading, "Najlepiej pasują" with the chord notes as large chips, "Pasują też" with the extras, a line "Zapis na <instrument> (strój B): D-dur" only when the instrument is transposed, the unpitched and unknown-instrument lines, and the sentence that no note is wrong. Large text and touch-friendly like the rest of the screen; the two groups are told apart by their labels and by chip style (filled vs outlined), never by colour alone. All copy is Polish and lives in `copy.ts`.
- **Contract**: the panel is a `region` with an accessible name; chips are plain text elements (test ids `hint-tones`, `hint-extras`, `hint-key`); new field `hint` added to the fake `GrajState` of the screen test.

### Success criteria
#### Automated
- `pnpm exec vitest run src/graj` passes: session test (hint present after the first chord, follows a chord change, follows a key change, uses the session instrument), screen tests (tones and extras rendered, key line only for a transposed instrument, drum and unknown-instrument lines, panel absent after Stop, no wording that judges notes)
- `pnpm lint && pnpm typecheck` passes
#### Manual
- On a phone the panel is readable at arm's length and does not push the Stop button off the first screen height on a 360 px wide viewport

## Phase 3: End-to-end check and docs
### Overview
Prove the panel in the real app and document where the data lives.

### Required changes
#### 1. e2e
- **File**: `e2e/graj.spec.ts`
- **Goal**: A new test: choose Pianino, see C E G in the tones; go back, choose Trąbka, see D Fis A and the line "D-dur"; raise the key one step and see the written notes change after the next bar line. Existing tests keep passing unchanged.
- **Contract**: uses the existing helpers and fake microphone of the spec; no timing assumption tighter than one bar at the default tempo plus a generous timeout.

#### 2. README
- **File**: `README.md`
- **Goal**: One sentence next to the repertoire note saying the note hints are data in `src/graj/hints/` (transposition table, scale per chord quality) and how to add an instrument.
- **Contract**: prose only.

### Success criteria
#### Automated
- `pnpm test:e2e` passes (the new test, the other Graj specs, the practice-log specs and the `?spike=nuty` spec)
- `pnpm build` passes
- `pnpm test` passes
#### Manual
- A music teacher looks at three instruments on a real phone (a piano, a transposing wind and a drum) and confirms the shown notes are the ones they would suggest

## Testing Strategy
Vitest for the pure core (table-driven over all 12 keys, instruments and qualities) and for session and screen with the existing fakes; Playwright for one flow through the real UI. The microphone and audio paths are untouched, so their specs are the regression net.

## Performance Notes
`chordHint` runs once per chord change (about once per beat or slower) on a few numbers; no effect on the audio scheduler (the engine's chord callback only gained a field).

## References
- Roadmap slice S-02 and Backlog Handoff row (`context/foundation/roadmap.md:114-124`, `:354`); PRD v2 FR-003, US-02 (`context/prd/prd-v2.md:77-83`, `:161`)
- ADR 0007 `context/discovery/decisions/0007-sheet-music-format.md`; ADR 0002 (no gamification)
- S-01 plan `context/archive/2026-12-07-graj-z-podkladem/plan.md`
- `src/graj/music/theory.ts`, `src/graj/music/sequencer.ts:31-80`, `src/graj/session.ts:117-152`, `src/graj/audio/engine.ts:83-86`, `src/graj/GrajScreen.tsx`

## Progress

### Phase 1: Hint logic and data
#### Automated
- [x] 1.1 `pnpm exec vitest run src/graj/hints src/graj/music` passes: the cases above, a table test that every transposition entry gives `writtenRoot = (soundingRoot + semitones) mod 12` for all 12 keys, and every key and quality yields tones that are the chord's own pitch classes in the written key — 3940367
- [x] 1.2 Every written spelling of a diatonic chord uses each letter at most once per chord (no "Fis" and "Ges" in one chord) for all 12 keys, all instruments of the table and all three qualities — 3940367
- [x] 1.3 `pnpm lint && pnpm typecheck` passes — 3940367
#### Manual
- [ ] 1.4 A trumpet or clarinet player (or a teacher) agrees the written notes in the cases above are the notes they would read

### Phase 2: Session state and screen panel
#### Automated
- [x] 2.1 `pnpm exec vitest run src/graj` passes: session test (hint present after the first chord, follows a chord change, follows a key change, uses the session instrument), screen tests (tones and extras rendered, key line only for a transposed instrument, drum and unknown-instrument lines, panel absent after Stop, no wording that judges notes) — 69b0183
- [x] 2.2 `pnpm lint && pnpm typecheck` passes — 69b0183
#### Manual
- [ ] 2.3 On a phone the panel is readable at arm's length and does not push the Stop button off the first screen height on a 360 px wide viewport

### Phase 3: End-to-end check and docs
#### Automated
- [x] 3.1 `pnpm test:e2e` passes (the new test, the other Graj specs, the practice-log specs and the `?spike=nuty` spec) — 692092f
- [x] 3.2 `pnpm build` passes — 692092f
- [x] 3.3 `pnpm test` passes — 692092f
#### Manual
- [ ] 3.4 A music teacher looks at three instruments on a real phone (a piano, a transposing wind and a drum) and confirms the shown notes are the ones they would suggest
