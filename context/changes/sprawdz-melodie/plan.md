# Sprawdź melodię (S-09) — Implementation Plan

## Overview
A player who wants to play a specific melody can open a small, optional "Sprawdź melodię" option inside Graj, play one of two public-domain melodies from the notes to a metronome, and see which notes matched the notes and which did not, described in words. It turns the hidden `?spike=nuty` prototype into a player-facing option (FR-007, roadmap S-09) by reusing the spike's recognition and comparison code, without telemetry, without a score in percent and without touching the start screen.

## Current State Analysis
- The start screen has exactly three entries and a log link (`src/start/entries.ts:12-16`, `src/start/StartScreen.tsx:16-34`); the roadmap risk for S-09 says the option must not become a fourth entry and stays inside Graj (`context/foundation/roadmap.md`, S-09 Risk).
- Routing is a tiny hash router in the main chunk: `Route = 'start' | 'graj' | 'dziennik'` (`src/start/route.ts:4-16`); `StartShell` renders Graj or the start screen inside one `<main>` (`src/start/StartShell.tsx:31-56`).
- Graj's first view is an instrument grid built by `orderInstruments` (`src/graj/GrajScreen.tsx:141-167`, `src/graj/instruments.ts:51-65`); tapping an instrument starts sound at once (`GrajScreen.tsx:126-132`), so the option must sit on this picker view, before any session.
- The spike is a lazily loaded chunk reached only by `?spike=nuty` (`src/main.tsx:9-11,34-38`, `src/spike-nuty/lazy.ts:6`) and keeps VexFlow and pitchy out of the main bundle.
- The spike's reusable parts are already separated from its screen: mic and audio context (`src/spike-nuty/audio/mic.ts:22,42`), metronome with count-in and click times (`audio/metronome.ts:56`), pitch tracker (`audio/pitchTracker.ts:21`), segmentation and grading (`logic/index.ts`, `gradeRecording` at `logic/timing.ts:56`, `ignoreOctave` at `logic/compare.ts:8-18`), the staff (`Staff.tsx:41`, `toAlignedBars`/`referenceBars` at `staffModel.ts:171,188`), result counts and rows (`results.ts` `summarize`, `noteRows`, `refIndexAt`) and the on-device recognition estimate (`telemetry/record.ts:219` `attemptDetails`, pure; it imports `functions/src/spike-nuty/recognition-estimate.ts`, not the queue).
- The spike screen sends one anonymous record per attempt with a device id (`SpikeScreen.tsx:321-352`, `telemetry/queue.ts`, `push/device-id.ts`) and shows `Wynik: N%` (`copy.ts:45`, `SpikeScreen.tsx:375`). PRD v2 says no playing data leaves the phone without an account (`context/prd/prd-v2.md:59,206`) and describes rather than grades (`prd-v2.md:112,207,219`; ADR 0003): neither the telemetry nor the percent score may reach the player option.
- The spike's melodies are in written pitch, 4/4: "Wlazł kotek", "Panie Janie" and a low-register test exercise (`logic/melodies.ts:207-226`); transposition exists only for B♭ clarinet and C (`logic/pitch.ts:17-20`).
- Instrument presets are Pianino, Gitara, Skrzypce, Flet, Perkusja, Ukulele, Wiolonczela, Trąbka (`src/profile/instruments.ts:7-16`); a profile may also hold free-text names such as "Klarnet".
- `useUnsavedWork` guards an update reload while something is running (`GrajScreen.tsx:98`).

## Desired End State
- On Graj's instrument picker a secondary button "Sprawdź melodię" (below the instrument grid, above "Wróć") opens `#melodia`. The start screen is unchanged: three entries and the log link.
- `#melodia` asks "Na czym grasz?" with the same grid as Graj minus Perkusja, then shows the chosen melody's notes on a staff (written for the instrument), a choice of two melodies and a big Start button. Start runs the spike's prep countdown, one-bar count-in and audible metronome while the microphone listens; the recording stops by itself one bar after the melody ends or with Stop.
- After the recording the player sees either:
  - the melody with what they played aligned under it on the staff, one line in words ("Zgodnie z nutami: 8 z 10. …") and a list of the notes that differed, each with its number, its name and what happened (za wcześnie, za późno, inna nuta, nie było jej, dodatkowa), with no percent and no information carried by colour alone; or
  - when nothing was heard or the recognition estimate is too low, a plain message that the app could not recognize the playing, with a tip, and no list of "wrong" notes.
- "Zagraj jeszcze raz" repeats; "Zmień melodię" returns to the melody choice; "Wróć" goes back to Graj. Leaving the screen releases the microphone and stops the metronome.
- Nothing is sent over the network and nothing is stored. `?spike=nuty` works exactly as before.

### Key discoveries
- The option can be built almost entirely from spike modules that do not import telemetry (`src/spike-nuty/logic/index.ts`, `audio/*.ts`, `Staff.tsx`, `staffModel.ts`, `results.ts`); only `SpikeScreen.tsx` wires the queue and device id (`SpikeScreen.tsx:4,25-27`).
- `attemptDetails` (`src/spike-nuty/telemetry/record.ts:219-261`) computes `estimate.estimatedAccuracy` on the device with no I/O, so the "could not recognize" rule needs no new heuristic.
- `ignoreOctave` in `gradeRecording` lets cello, guitar or a low-register flute play the melody in any octave (`logic/timing.ts:62`, `logic/compare.ts:8`).
- The staff draws black on a transparent background; the spike puts it on a white page (`SpikeScreen.tsx:360-361`), so the option needs a white card in the app's dark theme.

## What we're NOT doing
- No change to the start screen, its entries or the log link; no fourth entry.
- No change to anything under `src/spike-nuty/` or `functions/` (the spike, its telemetry and its server stay as they are); no move of the spike engine into a shared module.
- No telemetry, no device id, no network call, no storage of attempts, no history of results.
- No score in percent, no ranking, no badge or reward for a result (ADR 0002).
- Played minutes are not counted during a melody check (Graj and the played-minutes card keep counting as today).
- No tempo, prep-time, octave or metronome settings for the player; no new melodies or melody editor; no E♭ or F transposition.
- No diagnostics panel, no note-by-note table with cents and milliseconds.

## Implementation Approach
A new lazily loaded module `src/melodia/` holds the player option: a pure helper file (instrument mapping, the melodies offered, the result description and the "could not recognize" rule), its Polish copy, and the screen. The screen follows the spike's recording flow (mic opened inside the tap, metronome lead-in, pitch tracker from the downbeat, auto-stop, segmentation with click windows ignored) but imports the spike's modules instead of copying them, and leaves out every settings control, the diagnostics and the telemetry. Routing gets one route `melodia`; `StartShell` renders the lazy screen in a `Suspense` like `main.tsx` does for the spike, so VexFlow and pitchy stay out of the main chunk and the first sound of Graj is not delayed.

Alternatives considered: (a) linking the existing spike screen (`?spike=nuty`) from Graj — rejected, it sends a record per attempt with a device id and shows a percent score, both against PRD v2; (b) moving the spike engine into a shared module first — rejected for this slice, it rewrites imports and tests across about 30 spike files for no player-visible gain and the owner asked to keep S-09 small; (c) a fourth start-screen entry or a start-screen link — rejected by the roadmap risk and the owner's direction.

## Increments
| # | Name | Phases | Depends on | User-visible | Status | PR |
|---|---|---|---|---|---|---|
| 1 | Sprawdź melodię inside Graj | 1-2 | — | yes | in-progress | — |

## Critical Implementation Details
- **iOS audio gesture:** create/resume the `AudioContext` and call `openMic` synchronously inside the Start tap, as `SpikeScreen.tsx:257-264` does.
- **Teardown:** stop timers, metronome, tracker and mic and suspend the context on Stop, on auto-stop and on unmount (`SpikeScreen.tsx:213-226,312-317`); a Stop or unmount while the permission prompt is open must still release the mic (`SpikeScreen.tsx:272-276`).
- **Grading settings (fixed):** 60 BPM, 5 s prep, audible metronome, `autoLatency: true`, `ignoreOctave: true`; frames before half an eighth ahead of the downbeat are dropped and click windows of 80 ms are ignored, as in `SpikeScreen.tsx:228-243`. Sounding pitch is converted to written with `soundingToWritten` before grading.
- **Could-not-recognize rule:** show the message instead of the per-note description when the recording produced no note events, or when `attemptDetails(...).estimate.estimatedAccuracy` is below `RECOGNITION_MIN = 0.7` (a named constant in the helper file). `null` accuracy counts as not recognized.
- **Colour:** the staff keeps the spike's grade colours, but every fact on the result view is also in text (summary line and the list of differing notes); the legend names each colour in words.

## Phase 1: Melody check module
### Overview
The pure helpers, the copy and the screen of the option, tested in isolation with the spike's audio modules mocked.

### Required changes
#### 1. Helpers
- **File**: `src/melodia/melodyCheck.ts`, `src/melodia/melodyCheck.test.ts`
- **Goal**: Keep every decision of the option in one testable place.
- **Contract**:
  - `CHECK_MELODIES`: the spike melodies `wlazl-kotek` and `panie-janie` (by id from `MELODIES`), in that order; the low-register exercise is not offered.
  - `transpositionFor(instrumentName: string): Instrument` → `'clarinet-bb'` for names starting with "Klarnet" or "Trąbka" (case-insensitive), `'c'` otherwise.
  - `checkInstruments(profileInstruments: readonly string[]): InstrumentChoice[]` = `orderInstruments(...)` without "Perkusja".
  - `RECOGNITION_MIN = 0.7`; `describeCheck(input) → { kind: 'not-recognized' } | { kind: 'checked', matched: number, total: number, summary: string, differing: Array<{ nr: number, name: string, what: string }> }`, built from `summarize`/`noteRows` (`src/spike-nuty/results.ts`) and `attemptDetails` (`src/spike-nuty/telemetry/record.ts:219`).
#### 2. Copy
- **File**: `src/melodia/copy.ts`
- **Goal**: Polish player texts: title "Sprawdź melodię", "Na czym grasz?", melody choice label, Start/Stop, prep and count-in cues, "Zgodnie z nutami: N z M" summary with Polish plurals, the words for each kind of difference (za wcześnie, za późno, za krótko/za długo, inna nuta, nie było jej, dodatkowa), the not-recognized message with a tip (play closer to the phone, in a quiet room), the colour legend in words, "Zagraj jeszcze raz", "Zmień melodię", "Wróć", mic error messages. No word "Wynik", no "%".
#### 3. Screen
- **File**: `src/melodia/MelodyCheckScreen.tsx`, `src/melodia/MelodyCheckScreen.test.tsx`, `src/melodia/lazy.ts`
- **Goal**: The option's flow: instrument grid → melody staff with melody choice and Start → recording cue and Stop → result view (checked or not recognized) with "Zagraj jeszcze raz", "Zmień melodię" and "Wróć".
- **Contract**: default export `MelodyCheckScreen({ onBack }: { onBack: () => void })`; `lazy.ts` exports `LazyMelodyCheckScreen = lazy(() => import('./MelodyCheckScreen.tsx'))`; imports only from `src/spike-nuty/{audio,logic}/`, `Staff.tsx`, `staffModel.ts`, `results.ts`, `telemetry/record.ts` (for `attemptDetails` only), `src/graj/instruments.ts`, `src/profile/` and `src/pwa/` (`useUnsavedWork` while recording); never from `telemetry/queue.ts`, `telemetry/api.ts`, `telemetry/settings.ts` or `push/device-id.ts`. Staff drawn on a white card. Large touch targets in the style of `GrajScreen.tsx:46-51`.

### Success criteria
#### Automated
- Unit tests for the helpers and the screen pass (`pnpm test src/melodia`)
- The option imports no telemetry queue, API, settings or device id (`grep -rE "telemetry/(queue|api|settings)|device-id|fetch\(" src/melodia` finds nothing)
- Nothing under the spike or functions changed (`git diff --quiet feat/graj-z-podkladem/1 -- src/spike-nuty functions`)
- Lint and typecheck pass (`pnpm lint && pnpm typecheck`)
#### Manual
- On a phone with a real instrument, playing "Wlazł kotek" from the notes shows most notes as matching, and talking in a quiet room instead shows the could-not-recognize message

## Phase 2: Route, Graj entry and end-to-end check
### Overview
Make the option reachable from Graj, give it a URL that survives reload and Back, and prove the flow end to end with a fake microphone.

### Required changes
#### 1. Route
- **File**: `src/start/route.ts`, `src/start/route.test.ts`
- **Goal**: Add the `melodia` route.
- **Contract**: `Route = 'start' | 'graj' | 'dziennik' | 'melodia'`; `parseRoute('#melodia') === 'melodia'`; `routeHash('melodia') === '#melodia'`; the file still imports nothing.
#### 2. Shell
- **File**: `src/start/StartShell.tsx`, `src/start/StartShell.test.tsx`
- **Goal**: Render `LazyMelodyCheckScreen` in a `Suspense` for `melodia`, with `onBack` navigating to `graj`.
- **Contract**: start screen, Graj and the practice log behave as before; reloading on `#melodia` opens the option.
#### 3. Graj entry
- **File**: `src/graj/GrajScreen.tsx`, `src/graj/GrajScreen.test.tsx`, `src/graj/copy.ts`
- **Goal**: A secondary button "Sprawdź melodię" on the instrument-picker view only (below the grid, above "Wróć"), styled like the "Wróć" button, that navigates to `#melodia`.
- **Contract**: new optional prop `onCheckMelody?: () => void`; the button is rendered only when the prop is given; `StartShell` passes it. Tapping it starts no session and no sound.
#### 4. End-to-end
- **File**: `e2e/melodia.spec.ts`
- **Goal**: Start → Graj → "Sprawdź melodię" → instrument → staff visible → Start with Chromium's fake microphone → Stop → either the summary or the could-not-recognize message is visible; no request to `/api/` was made during the whole flow; "Wróć" returns to Graj.

### Success criteria
#### Automated
- The full unit suite passes (`pnpm test`)
- The new end-to-end spec passes and records zero requests to `/api/` (`pnpm test:e2e e2e/melodia.spec.ts`)
- Graj and the spike keep working end to end (`pnpm test:e2e e2e/graj.spec.ts e2e/spike-nuty-narrow.spec.ts`)
- The production build passes and the main entry chunk contains no VexFlow code (`pnpm build`, then the entry script named in `dist/index.html` has no `VexFlow` string)
- Lint and typecheck pass (`pnpm lint && pnpm typecheck`)
#### Manual
- On a phone, the start screen still shows three entries and the log link, and "Sprawdź melodię" is reachable on Graj's instrument picker on a 360 px wide screen without crowding it

## Testing Strategy
- Unit (Vitest): helpers (melody list, transposition mapping, Perkusja excluded, not-recognized rule at the threshold and with no events, summary wording without "%", differing-notes list); screen with the spike's audio modules mocked as in `src/spike-nuty/SpikeScreen.test.tsx:8-44` (instrument → staff → Start → Stop → result; mic denied shows the message and retry; unmount releases the mic; no telemetry module is imported); route parsing; shell routing and reload on `#melodia`; Graj button navigates and starts no session.
- E2E (Playwright): the new spec with Chromium's fake microphone and a request listener on `**/api/**`; the existing Graj and spike specs as the regression check.

## Performance Notes
The option is a separate lazy chunk; the main entry chunk must not grow by VexFlow or pitchy (NFR: first sound with a backing track within a dozen or so seconds). The service worker precaches every built JS file (`vite.config.ts:55`), so the option also opens offline.

## Migration Notes
None: no storage, no schema.

## References
- Roadmap slice S-09: `context/foundation/roadmap.md` (`### S-09: Sprawdź konkretną melodię`)
- PRD v2: `context/prd/prd-v2.md` (FR-007, NFR, business rule)
- ADR 0002 and 0003: `context/discovery/decisions/0002-grywalizacja-bez-waluty-i-rankingow.md`, `0003-joy-of-playing-and-played-minutes.md`
- Spike: `src/spike-nuty/README.md`, `context/archive/2026-11-15-spike-zagraj-i-sprawdz/`, `context/archive/2026-11-15-telemetria-zagraj-i-sprawdz/`
- Graj (S-01): `context/archive/2026-12-07-graj-z-podkladem/`

## Progress

### Phase 1: Melody check module
#### Automated
- [x] 1.1 Unit tests for the helpers and the screen pass (`pnpm test src/melodia`) — 3e50d43
- [x] 1.2 The option imports no telemetry queue, API, settings or device id (`grep -rE "telemetry/(queue|api|settings)|device-id|fetch\(" src/melodia` finds nothing) — 3e50d43
- [x] 1.3 Nothing under the spike or functions changed (`git diff --quiet feat/graj-z-podkladem/1 -- src/spike-nuty functions`) — 3e50d43
- [x] 1.4 Lint and typecheck pass (`pnpm lint && pnpm typecheck`) — 3e50d43
#### Manual
- [ ] 1.5 On a phone with a real instrument, playing "Wlazł kotek" from the notes shows most notes as matching, and talking in a quiet room instead shows the could-not-recognize message

### Phase 2: Route, Graj entry and end-to-end check
#### Automated
- [x] 2.1 The full unit suite passes (`pnpm test`) — dd0fe3f
- [x] 2.2 The new end-to-end spec passes and records zero requests to `/api/` (`pnpm test:e2e e2e/melodia.spec.ts`) — dd0fe3f
- [x] 2.3 Graj and the spike keep working end to end (`pnpm test:e2e e2e/graj.spec.ts e2e/spike-nuty-narrow.spec.ts`) — dd0fe3f
- [x] 2.4 The production build passes and the main entry chunk contains no VexFlow code (`pnpm build`, then the entry script named in `dist/index.html` has no `VexFlow` string) — dd0fe3f
- [x] 2.5 Lint and typecheck pass (`pnpm lint && pnpm typecheck`) — dd0fe3f
#### Manual
- [ ] 2.6 On a phone, the start screen still shows three entries and the log link, and "Sprawdź melodię" is reachable on Graj's instrument picker on a 360 px wide screen without crowding it
