<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: New visual design of the app screens (stage 1), increment 1 (A1 Shared UI layer and app shell)

**Plan**: context/changes/nowy-wyglad-ekranow/plan.md   **Scope**: increment 1 (phases 1-4)   **Date**: 2026-12-09
**Round**: 3   **Verdict**: APPROVED   **Findings**: 14

Base: `main` (increment 1 has no dependency). Diff: 50 files, +2776/-72 (code part ~1,750 lines in ~42 files; two read-only sonnet evidence passes were used, decisions are the reviewer's).

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS |
| Pattern Consistency | PASS |
| Success Criteria | PASS |

Architecture boundary gate: `context/architecture/model.c4` does not exist; gate not applicable.

## Success criteria (run locally, round 1)
| Row | Command | Result |
|---|---|---|
| 1.1, 2.1, 3.1, 3.2 (test) | `corepack pnpm exec vitest run --reporter=json` (full suite) | PASS: 1291/1291 tests, 399 suites, 0 failed |
| 1.2, 3.2 | `corepack pnpm typecheck`, `corepack pnpm lint` | PASS (exit 0, exit 0) |
| 3.2 | `corepack pnpm build` | PASS (exit 0; rebuilt with the test VAPID key for e2e) |
| 1.3 | `grep -rn "#[0-9a-fA-F]\{6\}" src/ui --include=*.tsx` | PASS (no match) |
| 2.2 | `test ! -e src/graj/Stepper.tsx` | PASS |
| 2.3 | `src/ui/README.test.ts` (in the suite) | PASS |
| 3.3, 4.1 | `corepack pnpm exec playwright test` (full e2e, own `vite preview` on 4173, `PLAYWRIGHT_BROWSERS_PATH` = ms-playwright cache) | PASS: 42/42 incl. `design-smoke.spec.ts` |
| 4.2 | screenshot harness | Not re-run (implementer's proof); PNGs present under the main checkout's `.worktrees/_screenshots/nowy-wyglad-ekranow/shell/`, `git status --porcelain` clean |

Manual rows: 3.4 is covered by `e2e/design-smoke.spec.ts` (mode + computed `--accent` per route, passing) and the shell screenshots; 4.3 checked on the screenshots (22 px margins at phone width, top bar, Start kicker, full-screen frame below 700 px as planned). 1.4, 2.4, 3.4 and 4.3 stay `[ ]` for the human (`manual-pending`).

## Findings

### F1 — The update bar sits outside the mode theme, so area 5 cannot build it from `src/ui`
- **Severity**: WARNING
- **Impact**: MEDIUM
- **Dimension**: Plan Adherence
- **Location**: src/start/StartShell.tsx:58-59; src/index.css:83-91; src/ui/Button.tsx:8-9
- **Detail**: `--accent`, `--btn-bg`, `--btn-fg`, `--outline-color` are defined only under `[data-mode]` (the `AppFrame` root). The shell renders `<UpdateBanner />` as a sibling of `AppFrame`, outside that root. Phase 15 rebuilds it as a `Panel` with an "Odśwież" `Button`; there a primary Button resolves `bg-(--btn-bg)` to nothing (transparent, inherited text) and outline borders lose their colour. Area 5 may not edit the shell or `index.css`, so it would have to stop.
- **Fix**: Give the status bar the mode tokens: render it inside the `data-mode` root (e.g. an `AppFrame` `status?: ReactNode` slot the shell fills with `<UpdateBanner />`, documented in the README), and add a test that a `Button` in that slot resolves the token background.
- **Decision**: FIXED (7f00fc5) — verified r2

### F2 — WeekStrip and Calendar cannot carry the per-day accessible names the journal tests pin
- **Severity**: WARNING
- **Impact**: MEDIUM
- **Dimension**: Plan Adherence
- **Location**: src/ui/WeekStrip.tsx:3-10,36; src/ui/Calendar.tsx:1-5,18-24
- **Detail**: Today each day `<li>` carries a spoken label (`src/practice/WeekView.tsx:58` `dayLabel(full, music, isToday)`; `src/month/MonthCard.tsx:142` `monthDayLabel(...)`), pinned by `WeekView.test.tsx:34` and `MonthCard.test.tsx:47-56` (`listitem` names such as "14 października: Dzień z muzyką (dziś)", the list found by its name). `WeekStripDay`/`CalendarDay` have no per-day name; the glyph is `aria-hidden`, so the played state reaches no screen reader; `Calendar` puts `label` on a wrapping `role=group`, not on the `<ul>`, and has no `today`. Area 2 would either regress accessibility and its tests or stop.
- **Fix**: Add an optional `name` per day (aria-label on the `<li>`) to `WeekStripDay` and `CalendarDay`, `today?` on `CalendarDay` (`aria-current="date"`), and put `Calendar`'s `label` on the `<ul>` (the list); test each.
- **Decision**: FIXED (7f00fc5) — verified r2

### F3 — WeekStrip: a played day with an action gets conflicting utilities
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/ui/WeekStrip.tsx:42
- **Detail**: The action button's class list holds both `bg-transparent` and `bg-played`, and `text-inherit` and `text-ink`; which wins depends on the generated CSS order, so the played tint (and dark text on the milk/pine frame) may not render on a "log a past day" button.
- **Fix**: Build the class string conditionally (tint and ink when played, transparent and inherit otherwise); assert the played button keeps its tint class only.
- **Decision**: FIXED (7f00fc5) — verified r2

### F4 — ChoiceGrid radio mode is not keyboard-operable
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/ui/ChoiceGrid.tsx:53-61
- **Detail**: Radio mode uses a roving tabindex (unchecked tiles `tabIndex=-1`) but has no arrow-key handler, unlike `ChoiceGroup.tsx:26-36`. A keyboard user reaches only the checked (or first) tile and can never choose another instrument (profile, melody pick).
- **Fix**: Share the ChoiceGroup arrow-key handler (one helper in `src/ui`) and use it in ChoiceGrid radio mode; add a keyboard test.
- **Decision**: FIXED (7f00fc5) — verified r2

### F5 — No primitive for the atlas `.notes` line (chord tones)
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: src/ui/index.ts (absent); atlas `grajek-ekrany.html` `.notes{font-size:28px;font-weight:720;letter-spacing:.05em}`, `hints()` on `#play`, `#answer`
- **Detail**: Phase 9's `HintNotes.tsx` must show the chord tones in the atlas `.notes` style and keep the `hint-tones`/`hint-extras` test ids (`src/graj/GrajScreen.tsx`, `GrajScreen.test.tsx`). No `src/ui` component renders that style and `Lead` takes no test id; under the plan's rule area 3 would have to stop.
- **Fix**: Add a `Notes` component (big tone line; renders a list of items or children, `aria-label`/`data-testid` passthrough), export it, add its row to the catalogue in `src/ui/README.md` (the living copy), and test it.
- **Decision**: FIXED (3bb4219) — verified r3. (r2 note, kept for history: incomplete. `Notes` (src/ui/Notes.tsx:7-12) renders one `<p>` with the items joined by spaces, so the chord tones are no longer list items. The contract area 3 must keep is a list: `GrajScreen.test.tsx:322-329` reads the `hint-tones`/`hint-extras` items, `e2e/graj.spec.ts:174-189` uses `getByTestId('hint-tones').locator('li')`; a `<ul>` passed as `children` would sit inside a `<p>` (invalid HTML). The atlas separator is ` · `, not a space. r2 fix: render `<ul>` (passthrough on it) with one `<li>` per item, inline, the ` · ` separator drawn as aria-hidden CSS/markup so each `li` text stays the bare note; drop the `children` branch or render it in a `<div>`; update the test to assert list items.)

### F6 — HeroLink drops the `aria-label` its type accepts
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/ui/HeroLink.tsx:12,23,29
- **Detail**: `aria-label` is in the prop type but never applied to the `<a>` or `<button>`; a caller passing it is silently ignored.
- **Fix**: Pass `aria-label` to both render branches (and test it), or remove it from the type.
- **Decision**: FIXED (7f00fc5) — verified r2

### F7 — README overstates passthrough; several components cannot carry test ids
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: src/ui/README.md:15; src/ui/BeatBar.tsx:1-7; src/ui/Row.tsx:4; src/ui/Notice.tsx:3-11
- **Detail**: README line 15 says `aria-*`, `role`, `id` and `data-testid` pass through on Art, Panel, BeatBar, RowList and Notice. Only Art and Panel take the full `Passthrough`; BeatBar takes only `data-testid`, RowList only `aria-label`/`data-testid`, Notice only `id`/`data-testid`. Areas read the README as the contract.
- **Fix**: Make BeatBar, RowList and Notice accept `Passthrough` (Notice keeping its `role` union), so the README line is true; test one passthrough each.
- **Decision**: FIXED (7f00fc5) — verified r2

### F8 — Released alone, increment 1 makes the journal hard to read
- **Severity**: WARNING
- **Impact**: HIGH
- **Dimension**: Plan Adherence
- **Location**: src/index.css:100-106 (journal mode milk/ink); old journal markup with white text, e.g. src/profile/CreateProfileScreen.tsx; screenshot `_screenshots/nowy-wyglad-ekranow/shell/dziennik.png`
- **Detail**: In journal mode the frame is milk, but the journal screens still use the old white-on-blue classes until area 2: on the create-profile screen the instrument names and the name field are nearly invisible. The brief's risk line says "each increment is still deployable", which holds technically (all tests pass) but not for a user. Fixing it in increment 1 would mean editing area 2's files.
- **Fix**: none in code; release increment 1 together with (or right before) increment 2, not on its own.
- **Decision**: ACCEPT — matches the brief's recorded risk "old-style screens sit inside the new frame"; raised as `decision-to-verify` (release order) for the human.

### F9 — Two files outside the owned list
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Scope Discipline
- **Location**: src/App.test.tsx:146-147; tsconfig.node.json:20
- **Detail**: `App.test.tsx` (owned by area 2) is adjusted because the planned seam turns `App`'s `<main>` into a `<div>`; `tsconfig.node.json` adds the new screenshot config to the typecheck. Both are forced by planned changes and minimal; area 2 branches from this increment, so no conflict.
- **Fix**: none
- **Decision**: ACCEPT — `out-of-plan-files` guard.

### F10 — `--color-brand` kept as an alias
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: src/index.css:11-12; src/practice/LogPractice.tsx:147
- **Detail**: The plan said remove it ("no other user"), but `LogPractice` still uses `bg-brand`; the alias to pine keeps it rendering. Area 2 rebuilds LogPractice; the alias can go once nothing uses it.
- **Fix**: none now
- **Decision**: ACCEPT — `adaptation` guard.

### F11 — Design smoke spec: the 47 px loop can be vacuous
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: e2e/design-smoke.spec.ts:41-47
- **Detail**: No assertion that at least one button was measured, and a fixed 300 ms wait. Today every route renders buttons and the spec passes; accent hexes duplicate the tokens by design.
- **Fix**: optional: `expect(heights.length).toBeGreaterThan(0)`
- **Decision**: ACCEPT — low value now; the area increments make the routes richer.

### F12 — One test file per component not followed
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Pattern Consistency
- **Location**: src/ui/primitives.test.tsx, src/ui/composites.test.tsx, src/ui/AppFrame.test.tsx
- **Detail**: The plan asked for one test file per component; the tests are grouped in three files but every component is covered (except the ChoiceGrid keyboard path, F4).
- **Fix**: none
- **Decision**: ACCEPT

### F13 — Unused `.ui-staff-lines` utility
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Pattern Consistency
- **Location**: src/index.css:163-166
- **Detail**: No component applies it, and screens cannot add classes; the melody staff is drawn by VexFlow inside a `Panel`, so it is not needed by phase 10.
- **Fix**: none (remove when convenient)
- **Decision**: ACCEPT

### F14 — The Notes separator is CSS generated content, not hidden from assistive tech
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: src/ui/Notes.tsx:14 (`not-last:after:content-['_·_']`, built as `content:" · "`)
- **Detail**: The r2 fix note asked for an aria-hidden separator. `::after` content is included in the accessibility tree by most browsers, so a screen reader may read "C · E · G". Each `li`'s DOM `textContent` stays the bare note (asserted in `composites.test.tsx`), which is the contract area 3's tests and `e2e/graj.spec.ts` rely on; the announced middle dot is harmless.
- **Fix**: Optional later: `content: ' · ' / ''` (alt text) if a screen-reader pass asks for it.
- **Decision**: ACCEPT — no functional or test-contract impact.

## Round 2
Re-review of fix commit 7f00fc5 (evidence `reviews/fix-r1.md`: red-first 5 failing before the fix, full suite 1297/1297 vs baseline 1291, typecheck/lint/build exit 0). Re-ran here: `vitest run src/ui src/start src/App.test.tsx` 130/130 PASS; `typecheck`, `lint`, `build` exit 0; `playwright test e2e/design-smoke.spec.ts e2e/update.spec.ts e2e/offline.spec.ts` 9/9 PASS (shell changed: `UpdateBanner` now in the `AppFrame` `status` slot inside the `data-mode` root). F1, F2, F3, F4, F6, F7 verified: each fix is in the diff and its test asserts the behaviour that failed (status slot inside the mode root, per-day `listitem` names and `aria-current`, list name on the `<ul>`, no `bg-transparent`/`text-inherit` on a played action day, arrow keys in ChoiceGrid radio mode via shared `radioKeys.ts`, `aria-label` on both HeroLink branches, passthrough on BeatBar/RowList/Notice) and the README rows match the code. F5 is incomplete (see F5). Regression sweep: the fix touched only `src/ui/**`, `src/start/StartShell.tsx` and the review folder (owned files); no ACCEPT/DISMISS finding was touched.

## Round 3
Re-review of fix commit 3bb4219 (F5 only; evidence `reviews/fix-r2.md`: red-first 1 failing with Notes.tsx reverted, full suite 1297/1297 vs baseline 1297, typecheck/lint/build exit 0). The fix matches the r2 note: `Notes` renders a `<ul>` with the passthrough props and one inline `<li>` per item, `items` is required and the `children` branch is gone. The ` · ` separator is CSS (`content:" · "` is in the built CSS), so each `li` text is the bare note. The test asserts `UL`, `aria-label` on the list and list items `['C','E','G']`, which fails on the old `<p>`. The README row matches the code. Re-ran here: `vitest run src/ui` 4 files 47/47 PASS; `typecheck` exit 0; `build` exit 0. Regression sweep: the code changes stay in `src/ui/Notes.tsx`, `src/ui/README.md` and `src/ui/composites.test.tsx` (owned files). `Notes` has no consumer yet. No ACCEPT/DISMISS finding was touched. The fix commit also rewrote this report's line endings (no content change apart from the F5 decision). One new OBSERVATION (F14, ACCEPT).

## Token fidelity (checked against the atlas CSS)
Colours ink/pine/lime/clay/sky/milk/paper/line/notice/notice-ink/played/focus/journal-accent match the atlas exactly; radii card 30, art 18, tile 15, button 12, field 10; Button min-height 47, padding 10/14, outline border `#869c8f`, journal primary pine on white (`.light .btn`); ActionList/TileGrid/ChoiceGrid gap 8; frame padding max(22px, safe area) below 700 px and 25 px card from 700 px; focus outline 3 px `#e28345` offset 3; accent per mode lime/clay/sky/`#d9e8c5`. Minor: Row border uses `currentColor/30` instead of `#8a9b8c70`, h1 steps 30 → 40 px instead of `clamp(30px,3.3vw,45px)`; both acceptable.

## Catalogue completeness
Every catalogue row exists in `src/ui/index.ts` with the planned props (supersets: `AppFrame.kicker`, `Notice.live`, optional Tile icon/caption). Gaps that would block an area are F1 (area 5), F2 (area 2), F5 (area 3) and F7 (test ids on BeatBar/RowList/Notice). Route contract (`JOURNAL_SECTIONS`, `journalSection`, `journalHash`, `routeMode`, `routeKicker`, `tydzien`) is complete and import-free apart from a type.
