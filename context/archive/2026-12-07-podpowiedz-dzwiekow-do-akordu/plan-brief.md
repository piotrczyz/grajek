# Podpowiedź dźwięków do akordu — Plan Brief
Full plan: `context/changes/podpowiedz-dzwiekow-do-akordu/plan.md` · slice text and owner directions: `change.md` · roadmap slice S-02 (`context/foundation/roadmap.md`) · PRD v2 US-02, FR-003 · ADR 0007

Skipped: rs-research (Jev unavailable, dry mode; the S-01 plan and a direct read of `theory.ts`, the sequencer, the engine, the session and the screen were enough), rs-frame (Jev unavailable; the slice states an outcome, no cause or fix to test).

## What & why
With S-01 this slice completes the prototype of test F1: a backing track plus notes that fit. While the music plays the player sees the notes of the current chord, already written for their instrument, so no one has to know their transposition (US-02).

## Starting point
Graj plays a backing track and shows the chord name at concert pitch. The session knows the instrument only as a name string; `ChordInfo` has degree, quality and name but not the key. No code anywhere spells, transposes or picks scales.

## Desired end state
Under the chord name a panel lists the chord notes and a few further fitting notes in written pitch for the chosen instrument (trumpet in C-dur over a C chord: D, Fis, A), follows chord and key changes, says "no note is wrong", and handles drums (no pitches) and unknown instruments (concert pitch, said openly).

## Complexity
MEDIUM — one increment, three phases, no schema, dependency or contract change. The logic is small and pure; the risk is correctness of transposition and spelling, which a table-driven test over all keys, instruments and qualities covers, plus a manual check by a player.

## Key decisions made
| Decision | Choice | Why | Source |
|---|---|---|---|
| Increments | one increment, three phases | owner: as few as sensible; fits the budget (rs-core §8) | Issue |
| Research / framing | skipped | Jev unavailable (dry mode); outcome stated, code read directly | Auto |
| What "written for the instrument" means | note names (Polish: C Des Es Fis As B H) in written pitch plus the written key; no staff, octaves or clefs | staff display is the stage-3 library (FR-013); names answer US-02 and fit a phone screen | Auto |
| Transposition source | small data table in the app, name-based, case- and diacritic-insensitive; presets plus common profile names (clarinet, saxophones, horn, bass guitar...) | ADR 0007 puts transposition in data; ten entries need no library whose status ADR 0007 says to verify; owner asked for easy-to-extend data | Auto |
| Trumpet and friends | written = sounding + 2 (B flat), alto sax +9, horn +7; guitar, ukulele, cello, violin, flute, piano 0 (octave shifts do not change names) | standard instrument pitches, `src/profile/instruments.ts:7-16` lists the presets | Auto |
| Spelling | letter-correct in the written key (scale notes), flat or sharp set of the key for others; one 12-entry tonic table with at most six accidentals | ADR 0007: spelling is why MIDI is rejected; keeps the names of `theory.ts:25-26` | Auto |
| Which notes "fit" | chord tones, plus the extras of one scale per chord quality: major pentatonic, minor pentatonic, dominant (0 2 4 7 9 10); Record over `ChordQuality` | beginner-safe small sets; per-chord scales stay right if non-diatonic chords are added; the exhaustive Record makes a new quality fail the typecheck until it has a scale | Auto |
| Unpitched and unknown instruments | drums: one line, any rhythm fits; unknown or "Inny": concert pitch, panel says so | the risk of the slice is a silently wrong transposition; saying so beats guessing; PRD: every instrument works from day one | Auto |
| Where the hint is computed | `chordHint` pure in `src/graj/hints/`, called from the session's `onChord`, stored in `GrajState.hint`; `ChordInfo` gains `key` | one source of the instrument; the screen stays presentational; the existing "chord name changed" trigger already re-fires on key changes (`engine.ts:83`) | Auto |
| Judging | none; panel states no note is wrong; groups told apart by label and chip style, not colour | PRD v2 supporting rules, ADR 0002 | Auto |
| Practice log, spike, audio, stored session | untouched | owner direction; no field added to `PlaySession` | Issue |

## Scope
In: `src/graj/hints/` (transposition, scales, spelling, `chordHint`), `ChordInfo.key`, session state `hint`, the panel and copy, tests, one e2e test, a README sentence. Out: staff notation, octaves, MusicXML, "play an answer" (S-03), microphone note recognition, new pieces or chord qualities, per-instrument defaults.

## Architecture / Approach
Pure data and logic (`transpositions.ts`, `scales.ts`, `spelling.ts`, `index.ts`) → `session.ts` computes the hint on each chord event → `GrajScreen` renders it. S-03 can read `GrajState.hint` or call `chordHint` for the phrase game.

## Increments at a glance
| # | Delivers | Depends on | User-visible | Key risk |
|---|---|---|---|---|
| 1 | Note hints for the current chord, per instrument | — (stacked on S-01's branch by the orchestrator) | yes | wrong transposition or spelling shown to a player |

## Phases at a glance
| Phase | Increment | Delivers | Key risk |
|---|---|---|---|
| 1 | 1 | hint logic, tables, `ChordInfo.key`, unit tests over all keys | spelling edge cases (double accidentals) |
| 2 | 1 | session state and Graj panel with copy | screen space on a 360 px phone |
| 3 | 1 | e2e check, README | bar-line timing of the key change in e2e |

## Open risks & assumptions
- Assumption: the owner's list of instruments is the presets plus free text; unknown free text shows concert pitch with an explicit line. A teacher check of three instruments is Manual (1.4, 3.4) and stays pending in an autonomous run.
- Pentatonic extras are one reasonable beginner choice, not the only one; they are data and can change without code changes.

## Success criteria (summary)
Unit tests for every instrument, key and chord quality; session and screen tests; one e2e flow; lint, typecheck, build and the full e2e suite green.
