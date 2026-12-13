# Tolerancja skróconych nut — Implementation Plan

## Overview
A player who shortens a note a little (a breath) must see it as correct in the "Zagrałeś" staff: a played note lasting at least 75% of its reference counts as rhythmically correct, is drawn with the reference duration and no leftover rest, and counts in "Zgodnie z nutami: X z Y". Every note status in the "Zagrałeś" staff also gets a non-colour cue (a glyph under the note, named in the legend) and status colours reach 3:1 contrast on white. Pitch grading, missed notes, onset (orange) rules and telemetry stay as they are.

## Current State Analysis
Verified against the code; the issue's "too strict" claim is only half true.
- Grading already tolerates a duration difference of up to 1 eighth, in both directions, on quantized integer eighths (`src/spike-nuty/logic/compare.ts:20-23`, `:110-116`). So a half note played as a dotted quarter (3 of 4 eighths) is already green, and so is a quarter played as an eighth (1 of 2, 50%). Today only a diff of 2 or more eighths gives a duration-only yellow (e.g. half as quarter, whole as dotted half; `src/spike-nuty/results.test.ts:75-77`, `:107-110`).
- Durations are quantized with `Math.round` and `max(1, …)` (`src/spike-nuty/logic/quantize.ts:19`), so the unrounded length is lost before `compare` sees it.
- The "shorter note plus rest" defect is rendering only: `toAlignedBars` draws every played note with its own length via `noteWithRest`, which adds a neutral grey rest for the remainder (`src/spike-nuty/staffModel.ts:121-135`, `:226-232`). A green note therefore reads as a mistake.
- The matched count already equals the number of green notes (`kindOf` → `good`, `src/spike-nuty/results.ts:30-58`; `describeCheck` in `src/melodia/melodyCheck.ts:57-63`).
- A missed note is a red rest in the played row (`staffModel.ts:222-243`); status is carried by colour only: `GRADE_COLOURS` (`staffModel.ts:8-12`); #ca8a04 is 2.94:1 on white (below 3:1), #16a34a 3.30:1, #dc2626 4.83:1, #6b7280 4.83:1.
- `Staff`, `staffModel` and the legend pattern are shared by the spike screen (`src/spike-nuty/SpikeScreen.tsx:379-393`) and the player option "Sprawdź melodię" (`src/melodia/MelodyCheckScreen.tsx:319`, `:362-370`, `src/melodia/copy.ts:80-86`), so both inherit the change.
- Telemetry (`src/spike-nuty/telemetry/record.ts:166`, `:227-232`) reads raw `durationMs`/`startMs` and the reference notes only; the record shape (`v: 1`) is untouched.
- AC-03 conflicts with today's code: a quarter played as an eighth (50%) is already green, so "graded as today" and "not tolerated" cannot both hold. See Key decisions in the brief (Consult, option A).

## Desired End State
- Shortening of 25% or less (played >= 75% of reference, measured on the unrounded length) never turns a pitch-matched note orange for its duration, whatever the note value (also a whole note played as 6 of 8 eighths).
- In "Zagrałeś", such a note is drawn with the reference value and no grey rest after it; a missed note is still a red rest; a note shortened beyond tolerance is drawn as today.
- Every graded item in the "Zagrałeś" row (ok, orange, error, extra, and the red rest of a missed note) carries a distinct glyph under it, explained in the legend of both screens; all status colours are >= 3:1 on white.

### Key discoveries
- The grade is decided in `compare.ts`; the draw decision in `staffModel.ts`; neither needs the BPM if `quantize` also hands over the unrounded length.
- `QuantizedNote` objects are built by hand in many tests (`compare.test.ts:8-24`, `staffModel.test.ts:30-45`, `results.test.ts:20-36`), so any new field on it must be optional.
- `StaffSlot` is the only data `Staff.tsx` receives, so the glyph needs a status on the slot.

## What we're NOT doing
- No change to early/late onset rules, wrong-pitch or missed-note grading, the ±1 eighth baseline, the 50%-quarter grading, or the lengthening side.
- No change to the telemetry record, `functions/`, the PRD non-goal on grading, or the BPM/latency correction.
- No new screen, no percent score, no change to the reference row's colours or glyphs.

## Implementation Approach
Keep the existing ±1 eighth rule and add an explicit rule next to it: a pitch-matched note whose unrounded length is at least 75% of the reference (and shorter than it) has its duration accepted. `quantize` gives each note an optional unrounded length; `compare` uses it (falling back to `durationEighths`) and exposes a boolean per reference entry saying the shortening was tolerated, so the staff does not recompute the rule. The staff draws tolerated notes at the reference value, capped so they never run into the next reference note, the next played onset or the bar end, which keeps both rows exactly eight eighths per bar. Status cue: a glyph per status under the played-row note, drawn by `Staff.tsx` in the status colour, plus the same glyphs in both legends; the yellow is darkened to meet 3:1. Alternatives rejected: replacing the ±1 rule by the ratio rule (flips 50% quarters from green to orange, contradicting "as today" and "orange rules unchanged"); drawing every green note at the reference duration (changes the 50% case rendering the issue leaves alone); pattern fills or note-head shapes (VexFlow styling is fragile, glyphs are testable).

## Increments
| # | Name | Phases | Depends on | User-visible | Status | PR |
|---|---|---|---|---|---|---|
| 1 | Tolerance for shortened notes and non-colour status cue | 1-3 | — | yes | in-progress | — |

## Phase 1: Grading tolerance
### Overview
Pitch-matched notes lasting at least 75% of the reference keep a correct duration; the rest of the grading is untouched.

### Required changes
#### 1. Unrounded length
- **File**: `src/spike-nuty/logic/quantize.ts`
- **Goal**: Keep the unrounded duration in eighths so the 75% rule does not depend on rounding (1.5 eighths for a dotted eighth).
- **Contract**: `QuantizedNote` gains optional `exactEighths?: number` (`durationMs / eighthMs`); `quantize` always sets it; `durationEighths` is unchanged.

#### 2. Compare
- **File**: `src/spike-nuty/logic/compare.ts`
- **Goal**: Accept the duration when the note is shortened by at most 25%.
- **Contract**: `CompareOptions.shortenedMinRatio` default `0.75`. Duration is ok when the existing `|diff| <= durationToleranceEighths` holds OR (played length `exactEighths ?? durationEighths`) / reference length >= `shortenedMinRatio` (small epsilon for float equality). Each `reference` entry gains `durationTolerated: boolean`: pitch matched, played shorter than the reference, ratio >= 0.75. A note with the wrong pitch, a missing note and an `extra` note are graded exactly as today; onset rules unchanged. `NoteGrade`, `scorePercent`, `pitchPercent` semantics unchanged.

#### 3. Tests
- **File**: `src/spike-nuty/logic/compare.test.ts`, `src/spike-nuty/logic/quantize.test.ts`, `src/spike-nuty/results.test.ts`
- **Goal**: Cover AC-01..AC-04 at the grading level.
- **Contract**: quarter played 1.5 eighths (dotted eighth) → green, `durationTolerated`, counted `good` by `summarize`; half played 3 → green, tolerated; whole played 6 → green (was orange); quarter played 1 eighth → same grade as before this change (green), not `durationTolerated`; half played 2 → still `rhythm`/orange; wrong pitch and missing → red as before; `quantize` sets `exactEighths`.

### Success criteria
#### Automated
- `pnpm test src/spike-nuty/logic src/spike-nuty/results.test.ts` passes, including new cases for a dotted-eighth quarter, a dotted-quarter half and a 6-of-8 whole note
- `pnpm typecheck` passes


## Phase 2: Staff drawing of tolerated notes and contrast-safe colours
### Overview
A tolerated note is drawn with the reference value and no grey rest; status colours reach 3:1.

### Required changes
#### 1. Staff model
- **File**: `src/spike-nuty/staffModel.ts`
- **Goal**: In the played row, a note whose reference entry has `durationTolerated` uses the reference duration as its length instead of the played one, so `noteWithRest` leaves no remainder.
- **Contract**: effective length = max(played length, min(reference duration, reference end − played start)); still clipped to the next played onset and the bar end, so both rows keep filling 8 eighths and a missing next note keeps its red rest. Notes not tolerated (including a 50% quarter) are drawn exactly as today. `StaffSlot` gains `grade: NoteGrade | 'extra' | null` (set on played-row notes and on the red rest of a missed note, `null` elsewhere) so the drawing layer can mark status.
#### 2. Colours
- **File**: `src/spike-nuty/staffModel.ts`
- **Goal**: Every status colour (`GRADE_COLOURS`, `EXTRA_COLOUR`) is at least 3:1 against #FFFFFF.
- **Contract**: only yellow changes, #ca8a04 → #a16207 (4.92:1); green, red and grey already pass. Neutral rest colour is not a status and stays.
#### 3. Tests
- **File**: `src/spike-nuty/staffModel.test.ts`
- **Goal**: AC-01, AC-02, AC-04 and the contrast half of AC-05 at the model level.
- **Contract**: quarter played as dotted eighth → one played-row note `q`, green, no rest slot for it; half as dotted quarter → `h` and no eighth rest; quarter as eighth → note `8` plus a rest as before; missed note → red rest with `grade: 'red'`; late tolerated note stays clipped (bars still total 8 eighths); a test computes the WCAG contrast of every `GRADE_COLOURS` value and `EXTRA_COLOUR` against white and expects >= 3.

### Success criteria
#### Automated
- `pnpm test src/spike-nuty/staffModel.test.ts` passes with the new cases
- `pnpm test` passes in full
- `pnpm lint && pnpm typecheck` passes


## Phase 3: Non-colour status cue and legends
### Overview
Each status in the "Zagrałeś" row can be told apart without colour; both legends explain it.

### Required changes
#### 1. Glyph per status
- **File**: `src/spike-nuty/staffModel.ts`, `src/spike-nuty/Staff.tsx`
- **Goal**: Draw one short glyph centred under every played-row item that has a `grade` (including the red rest of a missed note), in the status colour, bold, sans-serif, at least 13 px (design system label-sm), placed below the stave without overlapping the next system.
- **Contract**: exported `GRADE_MARKS: Record<NoteGrade | 'extra', string>` with four distinct glyphs, proposed ok `✓`, orange `!`, error `✗`, extra `+`; `Staff.tsx` reads `slot.grade` and writes the glyph with `context.fillText` at the note's x (`getAbsoluteX`); each glyph is an SVG text with a `data-grade` attribute so tests can find it. The reference row gets no glyphs. Tap behaviour on notes is unchanged.
#### 2. Legends
- **File**: `src/spike-nuty/copy.ts`, `src/melodia/copy.ts`, `src/spike-nuty/SpikeScreen.tsx`, `src/melodia/MelodyCheckScreen.tsx`
- **Goal**: Each legend entry shows the glyph next to the colour dot, so the legend is also readable without colour; the legend text keeps its meaning (colour word and rule).
- **Contract**: legend tuples keep `[grade, text]`; the glyph comes from `GRADE_MARKS`; Polish text only, no new jargon; the dot stays `aria-hidden`.
#### 3. Tests and docs
- **File**: `src/spike-nuty/Staff.test.tsx` (new), `src/spike-nuty/SpikeScreen.test.tsx`, `src/melodia/MelodyCheckScreen.test.tsx`, `src/spike-nuty/README.md`
- **Goal**: Prove AC-05 and that the screens show the new legend.
- **Contract**: rendering `Staff` for a result with ok, orange, error and extra notes yields four different glyphs under the played row and none under the reference row; the legends of both screens list all four glyphs; README gains two lines on the 75% rule and the glyphs.

### Success criteria
#### Automated
- `pnpm test src/spike-nuty src/melodia` passes, including the new Staff glyph test and legend assertions
- `pnpm lint && pnpm typecheck` passes
- `pnpm build` passes
- `pnpm test:e2e e2e/spike-nuty-narrow.spec.ts e2e/melodia.spec.ts` passes (the glyph row fits a 390 px wide screen without horizontal page scroll)
#### Manual
- On the hidden `?spike=nuty` screen at 390 px, a graded attempt with ok, orange and error notes can be told apart in greyscale or a deuteranopia/protanopia simulation, and the glyphs do not collide with the next system or the row label
- The glyphs and legend look consistent with the design standard (type size, ink contrast) and the result is noted in the PR description per AGENTS.md

## Testing Strategy
Unit tests for grading, staff model, contrast and glyph drawing (Vitest, jsdom; VexFlow renders SVG in jsdom as in existing Staff mocks, otherwise assert on the slots the model passes); one e2e run of the existing narrow-screen specs. Greyscale / colour-blindness viewing is manual.

## References
- Issue: `change.md` (AC-01..AC-05, constraints)
- Design standard: `context/foundation/design-system.md`
- Spike: `src/spike-nuty/README.md`; earlier changes `context/archive/2026-11-15-spike-zagraj-i-sprawdz/`, `context/archive/2026-12-08-sprawdz-melodie/`

## Progress

### Phase 1: Grading tolerance
#### Automated
- [x] 1.1 `pnpm test src/spike-nuty/logic src/spike-nuty/results.test.ts` passes, including new cases for a dotted-eighth quarter, a dotted-quarter half and a 6-of-8 whole note — 7e7dac2
- [x] 1.2 `pnpm typecheck` passes — 7e7dac2

### Phase 2: Staff drawing of tolerated notes and contrast-safe colours
#### Automated
- [x] 2.1 `pnpm test src/spike-nuty/staffModel.test.ts` passes with the new cases — 5d1bbc7
- [x] 2.2 `pnpm test` passes in full — 5d1bbc7
- [x] 2.3 `pnpm lint && pnpm typecheck` passes — 5d1bbc7

### Phase 3: Non-colour status cue and legends
#### Automated
- [x] 3.1 `pnpm test src/spike-nuty src/melodia` passes, including the new Staff glyph test and legend assertions — 512c655
- [x] 3.2 `pnpm lint && pnpm typecheck` passes — 512c655
- [x] 3.3 `pnpm build` passes — 512c655
- [x] 3.4 `pnpm test:e2e e2e/spike-nuty-narrow.spec.ts e2e/melodia.spec.ts` passes (the glyph row fits a 390 px wide screen without horizontal page scroll) — SKIPPED (e2e-skipped: Playwright chromium not installed) 512c655
#### Manual
- [ ] 3.5 On the hidden `?spike=nuty` screen at 390 px, a graded attempt with ok, orange and error notes can be told apart in greyscale or a deuteranopia/protanopia simulation, and the glyphs do not collide with the next system or the row label
- [ ] 3.6 The glyphs and legend look consistent with the design standard (type size, ink contrast) and the result is noted in the PR description per AGENTS.md
