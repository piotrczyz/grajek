<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Atlas design as a selectable alternative look (increment 3, A3)

**Plan**: context/changes/wyglad-atlas-do-wyboru/plan.md   **Scope**: increment 3 (phases 9-11)   **Date**: 2026-12-09
**Round**: 2   **Verdict**: APPROVED   **Findings**: 7 (F1-F6, O1)

Base: `feat/wyglad-atlas-do-wyboru/1` (stacked; `git diff feat/wyglad-atlas-do-wyboru/1...HEAD`,
commits 1de71b8..1b69b9f). Code diff: 12 files, +948/-0 outside `context/`. Reviewed inline by the
reviewer (Auto: the diff is additive views plus three small container hooks-ins; every file was read
directly instead of through evidence subagents).

File classification: every changed code file is in the A3 owned set (`src/graj/**` except
`Stepper.tsx`, `src/snapshot/**`, `src/melodia/**`, `e2e/atlas/graj-melodia.spec.ts`,
`e2e/screens/graj-melodia.screens.ts`). `src/graj/copy.ts` is planned but untouched (not needed:
no new copy). No out-of-plan files; no shared file (`src/atlas/**`, `src/design-choice/**`,
`e2e/support/**`, `src/graj/Stepper.tsx`, `src/spike-nuty/**`) edited.

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS |
| Pattern Consistency | PASS |
| Success Criteria | PASS |

Poster untouched: in `GrajScreen.tsx`, `MelodyCheckScreen.tsx` and `SnapshotCard.tsx` the diff only
adds `useDesign()` (first hook), an import and an `if (design === 'atlas') return <…AtlasView/>`
after the last hook call; the poster JSX below is byte-identical. Logic stays in the containers
(views are stateless, receive state and the containers' own handlers: `onChoose`, `reset`, `back`,
`start`, `stop`, `changeMelody`). Views compose `src/atlas/` only (`ScreenHeader`, `Lead`, `Art`,
`Notice`, `Notes`, `ChoiceGroup`, `ChoiceGrid`, `Stepper`, `Panel`, `Row`, `RowList`, `ActionList`,
`Button`); no local button/card/notice styling and no Tailwind classes in the A3 views. The atlas
`Stepper` is used, never `src/graj/Stepper.tsx`. One `InstrumentPicker` serves Graj and the melody
check. `Staff` stays imported from `src/spike-nuty/Staff.tsx` inside the lazy melodia chunk.

## Success criteria
| # | Command | Result |
|---|---|---|
| 9.1 / 10.1 | `corepack pnpm exec vitest run --reporter=json` (full suite, includes `src/graj`, `src/snapshot`, `src/melodia`) | PASS: 419 files, 1319/1319 tests |
| build | `corepack pnpm typecheck` / `lint` / `build` (test VAPID key) | PASS / PASS / PASS (exit 0) |
| 11.1 | `E2E_PORT=4185 corepack pnpm exec playwright test` against `vite preview --port 4185 --strictPort` (full suite, includes `e2e/atlas/graj-melodia.spec.ts`, `graj.spec.ts`, `melodia.spec.ts`) | PASS: 45/45 (1.3 min); atlas spec re-run alone 2/2 |
| 11.2 | screenshots outside git | PASS: 24 PNGs (poster/atlas pick, play, answer, snap, melody, mcount, mresult + 10 refs) in `.worktrees/_screenshots/wyglad-atlas-do-wyboru/graj-melodia/`; `git status --porcelain` clean |
| 11.3 (Manual) | screenshots compared with the atlas; PR check items | pending: a separate worker compares the shots; PR check items recorded in `pr-summary.md` |

## Findings

### F1 — Atlas Graj does not scroll to the top when the session ends
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/graj/GrajScreen.tsx:153-155, src/graj/GrajScreen.atlas.tsx:126
- **Detail**: The container scrolls `screenRef` into view when `ended` turns true, so after "Skończ" (at the bottom of the long playing screen) the player sees the result and the snapshot from the top. `screenRef` is attached only to the poster `<section>`; `GrajAtlasView` gets no ref, so in atlas the effect is a no-op and the ended view keeps the old scroll offset of the atlas frame (`atlas.css:120`, `overflow-y: auto`). The melody check already does it right (`sectionRef={contentRef}`). Behaviour differs between designs, against "no change to behaviour".
- **Fix**: pass `screenRef` to `GrajAtlasView` (e.g. a `sectionRef` prop as in `MelodyCheckAtlasView`) and attach it to the ended (and playing) `<section>`; add a unit assertion that `scrollIntoView` is called on end in atlas.
- **Decision**: FIXED (66f0ee6) — verified r2

### F2 — Empty visible notice box on "save failed" in atlas Graj
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/graj/GrajScreen.atlas.tsx:131-135
- **Detail**: `<Notice live>` receives three `{cond && …}` children. JSX passes them as an array, which `Notice`'s empty check (`src/atlas/Notice.tsx:16`, only `undefined | null | false | ''`) does not treat as empty, so when `view.result === 'save-failed'` (all three false) a padded, coloured, empty notice box renders above the warning. Not caught by tests or screenshots (no save-failed shot).
- **Fix**: compute the one message first (`const endMessage = view.result === 'saving' ? SAVING : … : null`) and render `<Notice live>{endMessage}</Notice>`; add a unit test for `result: 'save-failed'` asserting there is no empty status box (only the alert and the `SAVE_AGAIN` button).
- **Decision**: FIXED (66f0ee6) — verified r2

### F3 — Second atlas instrument picker in increment 4 (cross-increment duplication)
- **Severity**: OBSERVATION
- **Impact**: MEDIUM
- **Dimension**: Pattern Consistency
- **Location**: src/graj/InstrumentPicker.tsx:16-31 (A3); `feat/wyglad-atlas-do-wyboru/4:src/dograj/atlas/InstrumentPick.tsx` (A4)
- **Detail**: Within this increment there is exactly one picker, shared by Graj and the melody check (good). The parallel A4 branch carries a near-identical `InstrumentPick` (ScreenHeader + Lead + `ChoiceGrid onPick` mapped by label). Increments 2-5 are file-disjoint and stacked on 1 only, so neither can import the other's before merge; the natural home for a shared picker is `src/atlas/` (increment 1). Also `InstrumentPicker`'s `children` prop is never used.
- **Fix**: orchestrator decision outside A3: either promote the picker to `src/atlas/` (increment 1) and have A3/A4 import it, or let A4 import `src/graj/InstrumentPicker.tsx` once A3 is below it; drop the unused `children` prop then.
- **Decision**: ACCEPT — not fixable inside A3's owned files (area rule); flagged for the orchestrator / A4 review. Resolved by the orchestrator's O1 (shared picker promoted to `src/atlas/` in increment 1; A3 now imports it, verified r2).

### F4 — Fake-mic WAV helper copied into the atlas spec and the screens file
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Pattern Consistency
- **Location**: e2e/atlas/graj-melodia.spec.ts:13-36, e2e/screens/graj-melodia.screens.ts:16-38
- **Detail**: `toneWav()` is duplicated in both new files. The repo already keeps one copy per spec (`e2e/graj.spec.ts`, `e2e/dograj.spec.ts`, `e2e/dograj-track.spec.ts`, `e2e/played-minutes.spec.ts`), and the only shared place, `e2e/support/`, is owned by increment 1; importing from a spec would register its tests twice. Test-only code, follows the established pattern.
- **Fix**: follow-up (any change): extract one `e2e/support/fakeMic.ts` and use it in all six files.
- **Decision**: ACCEPT — consistent with the existing per-spec pattern; consolidation needs a file this increment does not own.

### F5 — Small presentation mappings repeated in the melody atlas view
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Pattern Consistency
- **Location**: src/melodia/MelodyCheckScreen.atlas.tsx:39-47, 136-139
- **Detail**: The atlas `Cue` repeats the poster `Cue`'s three-way choice of label (get ready / count-in / bar + play now), and the legend splits the copy strings on `': '` to get colour and meaning. Extracting a shared `cueText()` would edit the poster component, which the plan keeps literally unchanged; the split is fragile if a legend text ever drops the colon, but the copy is fixed.
- **Fix**: none now; if `copy.LEGEND` changes shape, store colour and meaning separately.
- **Decision**: ACCEPT — a deliberate consequence of "poster JSX unchanged" (plan, Implementation Approach).

### F6 — Visual states not covered by screenshots
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: e2e/screens/graj-melodia.screens.ts:56-101
- **Detail**: Shots are 390 px only (no 320 px narrow check from the plan's *Phone width*); the "checked" melody result (summary sentence in the large `Art` type, differing-notes rows, the legend without colour dots) and the `mix`/`listen`/`mplay` states have references but no app shot (the fake tone never matches a melody). The atlas snapshot also drops the poster's decorative note chips in the "Dźwięki" row (aria-hidden in poster, so no content loss).
- **Fix**: check these by hand on the preview (QA brief).
- **Decision**: ACCEPT — goes to the manual check in the PR.

## Notes for the caller
- F3 needs an orchestrator decision before A4 is approved (user rule: one instrument picker).
- Manual 11.3 stays pending (screenshot comparison by the separate worker; 320 px by hand).

### O1 — Local atlas instrument picker duplicates the shared one (orchestrator, `orchestrator-r1-inc-3.md`)
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Architecture
- **Location**: src/graj/InstrumentPicker.tsx (deleted), src/graj/GrajScreen.atlas.tsx:111-119, src/melodia/MelodyCheckScreen.atlas.tsx:56-64
- **Detail**: Graj and the melody check used a local atlas picker while `src/atlas/InstrumentPicker.tsx` (increment 1) is the shared one.
- **Fix**: use the shared picker, map the label back to `InstrumentChoice`, delete the local file.
- **Decision**: FIXED (66f0ee6; local picker deleted in b370bd3) — verified r2

## Round 2
Re-review of fix commits b370bd3 and 66f0ee6 (evidence `reviews/fix-r1-inc-3.md`).
- F1: `GrajAtlasView` takes `sectionRef`, attached to the ended and playing `<section>`; the container passes `screenRef` (`GrajScreen.tsx:186`), whose effect (`GrajScreen.tsx:156`) now scrolls in atlas too. Test `scrolls the ended view into view, like the poster` asserts `scrollIntoView({block:'start'})`; red-first recorded in the evidence.
- F2: one precomputed `endMessage` (null on `save-failed`) goes to `<Notice live>`, which then renders the unstyled live region (`src/atlas/Notice.tsx:17`). Test asserts the alert, the unstyled status region and the `SAVE_AGAIN` button; red-first recorded.
- O1: both views import `InstrumentPicker` from the `src/atlas/index.ts` barrel (exported at line 13), `onChoose(label)` mapped back to the `InstrumentChoice`; `src/graj/InstrumentPicker.tsx` is deleted and no import of it remains in `src/` or `e2e/`. Roles, names and test ids unchanged (atlas tests and e2e green).
- Poster JSX unchanged: the diff of `GrajScreen.tsx`, `MelodyCheckScreen.tsx`, `SnapshotCard.tsx` against the base has 0 removed lines; no `className`/`style` in the three atlas views.
- Regression sweep: no ACCEPT/DISMISS finding touched; the fix stayed in A3-owned files (plus `fix-r1-inc-3.md`).

| Command | Result |
|---|---|
| `corepack pnpm exec vitest run src/graj src/melodia` | PASS: 227/227 |
| `corepack pnpm typecheck` | PASS (`tsc -b`, no errors) |
| `VITE_VAPID_PUBLIC_KEY=test corepack pnpm build` | PASS (exit 0) |
| full vitest suite, lint, e2e (atlas/graj/melodia specs) | not re-run; from `fix-r1-inc-3.md`: 1324/1324 (baseline 1319, no new failures), lint clean, e2e 9/9 |
