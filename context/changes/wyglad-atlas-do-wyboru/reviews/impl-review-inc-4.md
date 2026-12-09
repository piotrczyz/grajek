<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Atlas design as a selectable alternative look — increment 4 (A4, Dograj się)

**Plan**: context/changes/wyglad-atlas-do-wyboru/plan.md   **Scope**: increment 4 (phases 12-13)   **Date**: 2026-12-09
**Round**: 2   **Verdict**: APPROVED   **Findings**: 4 (+ orchestrator O1, verified r2)

Diff: `git diff feat/wyglad-atlas-do-wyboru/1...HEAD` (stacked on increment 1), 16 files, +1076/-4;
code part 15 files, so two read-only evidence passes (plan drift; safety and patterns) ran on sonnet.

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS |
| Pattern Consistency | PASS |
| Success Criteria | PASS |

## File classification
- In plan and diff: `src/dograj/DograjScreen.tsx` (+60, additive: `useDesign()` as first hook, atlas early return at :409 after the last hook at :232; poster JSX from :466 byte-unchanged), `src/dograj/DograjScreen.atlas.tsx` and `src/dograj/atlas/*.tsx` (9 sub-views, allowed split), `src/dograj/copy.ts` (+4 constants), `e2e/atlas/dograj.spec.ts`, `e2e/screens/dograj.screens.ts`, plan.md (`## Increments` row and `## Progress` ticks only).
- In diff, not plan: `src/dograj/DograjScreen.atlas.test.tsx` (the planned "atlas render tests", inside the owned `src/dograj/**`).
- In plan, not diff: none. No file outside the A4 owned set; no shared file (`src/atlas`, `src/design`, `src/design-choice`, existing `e2e/*.spec.ts`, `src/graj/Stepper.tsx`) touched; `DograjScreen.test.tsx` and `DograjTrackScreen.test.tsx` unchanged.

## User rules checked
- **Poster visually unchanged (AGENTS.md, design-system.md):** the poster branch of `DograjScreen.tsx` is untouched; the poster unit tests and `e2e/dograj.spec.ts`, `e2e/dograj-track.spec.ts` pass unchanged; poster screenshots captured next to atlas ones.
- **No duplication:** atlas views have no `className`, no `style`, no new CSS; every component comes from the `src/atlas/index.ts` barrel (ActionList, Art, Button, ChoiceGrid, ChoiceGroup, Lead, Notice, Panel, Row, RowList, ScreenHeader, Stepper, Waveform; all exported); atlas `Stepper` used (`atlas/RecordSetup.tsx:4`), never `src/graj/Stepper.tsx`. Views are stateless (only a DOM `useRef` for the hidden file input, `atlas/TrackImport.tsx:47`); all state and handlers stay in the container. `atlasFinished` (`DograjScreen.tsx:410-415`) repeats the poster's `finished` condition verbatim (one derived boolean, acceptable).

## Findings

### F1 — Atlas hides the setup controls while recording; poster keeps them disabled
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: `src/dograj/DograjScreen.atlas.tsx:84` (`showControls = !finished && !running`) vs poster `showControls = !finished` with `disabled={locked}`
- **Detail**: While a take runs, poster still shows base/style radios, tempo/key steppers and track radios disabled; atlas shows only the art, the base row and "Skończ". The atlas spec page `record` (`design/grajek-ekrany.html:55`) draws exactly that (art, "Ścieżka bazowa" row, stop action), so the atlas view follows its spec. The plan's intent ("no change of Szybciej semantics": tempo/key cannot change during a take) holds: hidden controls cannot be operated, and no handler or state changed. The poster-only assertions (`DograjScreen.test.tsx:131-139`, `e2e/dograj.spec.ts:85`) run in the default design and pass; the atlas test asserts the controls are absent while recording (`DograjScreen.atlas.test.tsx:109-120`). The implementer did not record it as an adaptation; it is raised here as an `adaptation` guard.
- **Fix**: none.
- **Decision**: ACCEPT — atlas-faithful presentation difference, behaviour (no settings change during a take) preserved.

### F2 — Atlas unit tests cover the main path only
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: `src/dograj/DograjScreen.atlas.test.tsx:85-153`
- **Detail**: Seven tests cover instrument pick, setup, record/stop, take result (listen, "Udostępnij", again), delete with confirmation and the loaded-recording empty state. Not covered in atlas units: mic-failed / prepare-failed / save-failed / too-short / play-failed notices, share preparing/ready/failed, stepper bounds, a selected file. The import path (broken file alert, select, delete) is covered by `e2e/atlas/dograj.spec.ts:110-129`; the notice texts come from the same `copy.ts` constants as poster.
- **Fix**: optional: add atlas render tests for the failure notices and the share states.
- **Decision**: ACCEPT — Phase 12 criterion met; remaining branches pass fixed copy into shared `Notice`.

### F3 — Some Dograj states have only reference shots, not live atlas shots
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: `e2e/screens/dograj.screens.ts:30-68`
- **Detail**: Live shots exist for pick, setup, import-empty, import, deltrack in both designs; count, record, take, playback, takes, export, delete exist only as `ref-*` (the file says so; these need a microphone). The e2e flow exercises them under atlas. Screens run verified: 5 passed, shots written outside git.
- **Fix**: none.
- **Decision**: ACCEPT — capture limitation stated in the file; Manual 13.3 stays pending for the screenshot comparison.

### F4 — Empty takes list renders an empty `<ul>` next to the notice
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: `src/dograj/atlas/TakesList.tsx:53-54`
- **Detail**: Reported by the evidence pass. Poster does the same (`DograjScreen.tsx:772-773`).
- **Fix**: none.
- **Decision**: DISMISS — parity with poster, no visible or accessibility effect.

## Success criteria
| # | Check | Result |
|---|---|---|
| 12.1 | `corepack pnpm exec vitest run src/dograj` | PASS — 16 files, 123 tests |
| 13.1 | `E2E_PORT=4186 playwright test` (full suite incl. `e2e/atlas/dograj.spec.ts`, `e2e/dograj.spec.ts`, `e2e/dograj-track.spec.ts`), own `vite preview --port 4186`, test VAPID key | PASS — 45 passed (41.5 s); port 4186 instead of the planned 4176 (parallel-run allocation) |
| 13.2 | `playwright test -c playwright.screens.config.ts e2e/screens/dograj.screens.ts` with `SCREENSHOT_DIR` in the scratchpad | PASS — 5 passed, `git status` clean |
| 13.3 | Screenshots compared with the atlas; PR check items recorded | pending (Manual; screenshots in `.worktrees/_screenshots/wyglad-atlas-do-wyboru/dograj/`, compared by a separate worker) |
| build | `corepack pnpm build` | PASS |
| typecheck | `corepack pnpm typecheck` (`tsc -b`) | PASS |
| lint | `corepack pnpm lint` | PASS |
| full unit suite | `vitest run --reporter=json` | PASS — 1315/1315 tests, 0 failed |

Architecture gate: `context/architecture/model.c4` absent; not run.

## UI check notes (design-system.md *Sprawdzenie przed oddaniem zmiany UI*)
- Checked: atlas views against atlas pages `dpick`, `base`, `dsetup`, `import`, `deltrack`, `count`, `record`, `take`, `takes`, `export`, `delete`, `playback` (structure from the spec; live shots for pick/setup/import/deltrack); 390 px screenshots of both designs; roles, names and test ids kept; visible focus comes from the shared atlas set (no local styles).
- Not checked here: 320 px width, contrast by measurement; no animation added by this increment (the shared `Waveform` is decorative).

## Round 2
Scope: the orchestrator's O1 (`reviews/orchestrator-r1-inc-4.md`, local atlas instrument picker duplicated the shared one), fixed in `85b339f` (delete `src/dograj/atlas/InstrumentPick.tsx`) and `66dcde9` (`DograjScreen.atlas.tsx` uses `InstrumentPicker` from the `src/atlas/index.ts` barrel, exported at `src/atlas/index.ts:13`). Evidence: `reviews/fix-r1-inc-4.md`.

- **O1 — FIXED (66dcde9) — verified r2.** The instrument step renders the same tree as before: `<section aria-labelledby="dograj-title">`, `ScreenHeader id="dograj-title"` with `TITLE`, `Lead` with `CHOOSE_INSTRUMENT`, `ChoiceGrid` keyed by label (inside the shared picker), back `Button` passed as `children`; the label maps back to the area's `InstrumentChoice` (`DograjScreen.atlas.tsx:81-98`). No local picker file, no `className`/`style` under `src/dograj/atlas` or in `DograjScreen.atlas.tsx`. Poster JSX unchanged: no fix commit touches `src/dograj/DograjScreen.tsx`. Fix stayed inside owned files; no ACCEPT/DISMISS finding touched.
- Re-run here: `corepack pnpm exec vitest run src/dograj` PASS (16 files, 123 tests); `corepack pnpm exec tsc -b` PASS (exit 0); `corepack pnpm build` PASS. From `fix-r1-inc-4.md` (not re-run): full unit suite 1318/1318, eslint clean, e2e `e2e/atlas/dograj.spec.ts` + `e2e/dograj.spec.ts` 3 passed. No test added (pure refactor covered by existing specs), so no red-first proof expected.
- Verdict stays APPROVED. `pr-summary.md` unchanged (nothing the client sees changed).
