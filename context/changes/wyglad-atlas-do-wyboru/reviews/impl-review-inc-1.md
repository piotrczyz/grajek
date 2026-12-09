<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Atlas design as a selectable alternative look (increment 1)

**Plan**: context/changes/wyglad-atlas-do-wyboru/plan.md   **Scope**: increment 1 (phases 1-4)   **Date**: 2026-12-09
**Round**: 2   **Verdict**: APPROVED   **Findings**: 6

Base: `main` (`git diff main...HEAD`, 7 commits a634af8..cbe1f1d). Code diff: 60 files, +2408/-13
outside `context/` and prose. Evidence gathered by two read-only subagents (plan drift; safety and
patterns) plus direct reading of the frame, provider, shell, journal, atlas CSS and docs.

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS |
| Pattern Consistency | PASS |
| Success Criteria | PASS |

## Weighted checks (orchestrator focus)
1. **Poster untouched and default.** `DesignFrame` poster branch renders `<main className={posterClassName}>`
   with `data-atlas-mode={undefined}` (no attribute), `{null}` and a context provider (no DOM);
   `StartShell` keeps `key={route}`, wrapper class stays `poster-route` in poster; `App.tsx` changes
   are the frame and the `<DesignPicker />` after `InstrumentsCard`. `App.test.tsx`/`StartShell.test.tsx`
   are additions only (numstat 49/0, 27/0). Every existing e2e spec passes unedited (42/42) and
   `design-switch.spec.ts` asserts poster computed styles (body `rgb(30, 58, 138)`, root 16 px,
   `.poster-app` background). Poster journal screenshot: selector section in the journal radio
   pattern (border-2, rounded, yellow checked), rest unchanged. PASS.
2. **Switch.** `parseDesign` falls back to poster; `designStore.load` never rejects; provider gate
   500 ms, late load ignored once the user chose (`chosen` ref), save failure swallowed by design;
   `html[data-design]` mirrored in a layout effect. Unit + e2e prove: default poster, `'neon'` →
   poster, switch without navigation (window marker survives), "Zagrałem!" panel stays open,
   reload keeps atlas, "Plakat" returns, same `<main>` node, profile `load` called once. PASS.
3. **No duplication / no leak.** Atlas set only in `src/atlas/`; every element rule starts with
   `html[data-design="atlas"]`; component classes `atlas-*` in `@layer components`; tokens
   `--color-atlas-*`/`--radius-atlas-*`/`--font-atlas-*` (no clash with poster or Tailwind names);
   no keyframes/font-face/base layer. README lists every export and the area rule; one table row
   was detached (F5, fixed in review). PASS.
4. **Foundation completeness for areas A2-A5.** Exports available: `useDesign`, `useSetDesign`,
   `DesignProvider initialDesign`, `KickerContext`, all old `src/ui` components (incl. `LinkButton`,
   `TileGrid`, `RowList`, `TextInput`/`Select`/`TextArea`, `ToggleGroup`, `Notice role=alert`),
   atlas `Stepper` with the poster contract, `setDesign`, `shot`/`atlasShot(area)`. Two gaps would
   force an area to stop or to work on a flaky helper: F1 (A5 update bar) and F2 (`setDesign`).

## Findings

### F1 — Atlas frame leaves no room for an in-flow bottom strip (A5 contract unreachable)
- **Severity**: WARNING
- **Impact**: MEDIUM
- **Dimension**: Architecture
- **Location**: src/atlas/atlas.css:107-120 (`.atlas-frame { height: 100%; overflow-y: auto }`); src/index.css:22-27 (`html, body, #root { height: 100% }`, `body { overflow: hidden }`); src/App.tsx:122, src/start/StartShell.tsx:73 (`<UpdateBanner />` is a sibling after the `<main>`)
- **Detail**: The plan's cross-area contract says A5's atlas update bar "stays in normal flow at the bottom and never covers screen actions" (plan.md *Cross-area contracts*; old review inc-5 F1). In atlas, the frame takes the full height of `#root` and the body does not scroll, so any in-flow element after `<main>` is clipped off-screen. A5 owns only `src/pwa/**` and may not pass `className`/`style` or add local styling, so the only way out is an edit to shared files (`atlas.css`), which the area rule forbids: A5 would end `blocked`. The old `AppFrame` solved this with a `status` slot; it was dropped in the port and nothing replaced it.
- **Fix**: In `src/atlas/atlas.css`, under `html[data-design="atlas"]`, make `#root` a flex column and let `.atlas-frame` take `flex: 1 1 auto; min-height: 0` (instead of `height: 100%`, keeping the ≥700 px card), and add an atlas status-strip component (e.g. `AtlasStatusBar`: light panel in normal flow, safe-area bottom padding) exported from `src/atlas/index.ts` with a README row and a unit test; add an e2e or unit assertion that an element after the frame is inside the viewport at 390 × 844.
- **Decision**: FIXED (006604e) — verified r2; a missing frame feature in the foundation; the area rule routes it to increment 1, and fixing it now keeps A5 from blocking.

### F2 — `setDesign` can create an empty database before the app's migrated open
- **Severity**: WARNING
- **Impact**: LOW
- **Dimension**: Safety & Quality
- **Location**: e2e/support/design.ts:15
- **Detail**: The helper calls `indexedDB.open('grajek')` without a version right after `page.goto('./')` resolves. If the app's versioned open (`src/storage/db.ts:65`, `openDB(name, migrations.length)`) has not been issued yet (the provider opens the DB in a `useEffect` after the first commit, not guaranteed before the `load` event), the unversioned open creates version 1 with no stores; the app then upgrades from `oldVersion = 1` and skips `migrations[0]` (`db.ts:69`), leaving a broken database, and the helper's `transaction('profile')` throws. It passed here (7/7), but all four area specs are built on this helper and run in parallel under load.
- **Fix**: Before opening, wait for the app's database, e.g. `await page.waitForFunction(async () => (await indexedDB.databases()).some((d) => d.name === 'grajek' && (d.version ?? 0) >= 1))`, or open with no version only after checking `objectStoreNames.contains('profile')` and retrying (close and poll) when it is missing.
- **Decision**: FIXED (006604e) — verified r2; one unambiguous fix in an owned file; the helper is shared by every area increment.

### F3 — `PracticeTimeCard` test failed once in the full run
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: src/practice-time/PracticeTimeCard.test.tsx:73
- **Detail**: Full `vitest run` (JSON reporter): 1308 tests, 1307 passed, 1 failed (`holds a reload onto a new version while the editor is open…`, `expected true to be false`). The file is not touched by the diff and passed 3/3 when re-run alone: a timing-sensitive test under full-suite load, not a regression of this increment.
- **Fix**: none in this change; worth a separate look if it recurs.
- **Decision**: ACCEPT — pre-existing flakiness outside the increment's files.

### F4 — Small nits in the shared set
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Pattern Consistency
- **Location**: src/design-choice/DesignPicker.tsx:21 (`atlas-design-picker` has no CSS rule); src/atlas/README.test.ts:6-22 (checks only PascalCase exports, not column content); src/atlas/atlas.css:7 (`@theme static` emits ~23 atlas-prefixed variables on `:root` in poster too); src/design-choice/DesignProvider.tsx:66 (`useMemo` of a primitive)
- **Detail**: None changes behaviour; the static theme variables are all atlas-prefixed and collide with nothing.
- **Fix**: optional clean-up in a later round.
- **Decision**: ACCEPT — no functional effect.

### F5 — README catalogue row detached from the table
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: src/atlas/README.md:55
- **Detail**: A blank line before the `DesignPicker` row ended the table, so the row rendered as a paragraph (the README test still passed because it matches any `|` line).
- **Fix**: remove the blank line.
- **Decision**: FIXED (f056e29) — applied in review; `vitest run src/atlas/README.test.ts` passes.

### F6 — Atlas option shows unconverted screens until the area increments land
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Scope Discipline
- **Location**: screenshot `atlas-start.png` (start screen in the atlas frame: poster markup on the pine background, "Utwórz profil" text unreadable)
- **Detail**: Expected interim state: the selector is visible from increment 1 and the screens get their atlas views in A2-A5.
- **Fix**: none; merge the stack together as the plan recommends.
- **Decision**: ACCEPT — plan-brief Key decisions, row "Release" (Consult): selector visible from increment 1, merge the stack together.

## Success criteria (run in this review)
| Criterion | Command | Result |
|---|---|---|
| 1.1, 2.1, 2.3, 3.1 | `corepack pnpm exec vitest run --reporter=json` (full suite, once) | PASS with F3: 1308 tests, 1 unrelated flaky failure, passes alone 3/3 |
| 1.2, 2.3, 3.2 | `corepack pnpm typecheck`; `corepack pnpm lint`; `corepack pnpm build` | PASS (exit 0, no diagnostics) |
| 2.2 | grep for unscoped element rules in `src/atlas/atlas.css` | PASS (every element rule starts with `html[data-design="atlas"]`) |
| 4.1 | `E2E_PORT=4174 corepack pnpm exec playwright test e2e/design-switch.spec.ts` (own preview on 4174, test VAPID key) | PASS 7/7 |
| 4.2 | full e2e suite (`E2E_PORT=4174`, same build; default-port run equivalent) | PASS 42/42, no spec edited |
| 4.3 | `playwright test -c playwright.screens.config.ts e2e/screens/shell.screens.ts` | PASS 5/5; 6 PNGs in `.worktrees/_screenshots/wyglad-atlas-do-wyboru/shell/`; `git status --porcelain` empty |

Manual rows 1.3, 2.4, 3.3, 4.4 stay pending (`manual-pending`); the poster journal screenshot at
390 px shows the selector in the journal radio pattern, 320 px not checked.

## Out-of-plan files
None in code; `context/changes/wyglad-atlas-do-wyboru/{change.md,design-map.md,plan-brief.md,plan.md,design/grajek-ekrany.html}` are plan material.

## Round 2
Re-review of fix commit 006604e (F1, F2) against `reviews/fix-r1.md`; no subagents, no full-suite re-run.
- **F1 verified.** `html[data-design="atlas"] #root` is a flex column; `.atlas-frame` is `flex: 1 1 auto; min-height: 0`
  (desktop `flex: 0 1 auto`, the 580 px card minimum kept); `AtlasStatusBar` exported from `src/atlas/index.ts`, README
  row, unit test. The new e2e test appends an `.atlas-status-bar` after the frame and asserts it lies inside the
  844 px viewport; fix-r1 records it red on the pre-fix CSS (bottom 867 px).
- **F2 verified.** `e2e/support/design.ts:13` waits until `indexedDB.databases()` lists `grajek` at version >= 1 before
  its unversioned open.
- **Poster untouched.** The only new element rule is atlas-scoped (`html[data-design="atlas"] #root`); the other changes
  are inside `.atlas-frame` / the new `.atlas-status-bar` class, which only atlas markup carries. The poster computed-style
  e2e test passes unchanged.
- **Regression sweep.** The fix touched only increment-1 owned files (`src/atlas/**`, `e2e/design-switch.spec.ts`,
  `e2e/support/design.ts`) plus this report's Decision lines; F3/F4/F6 (ACCEPT) and F5 untouched.

| Check | Command | Result |
|---|---|---|
| Atlas unit | `corepack pnpm exec vitest run src/atlas` | PASS, 5 files, 51 tests |
| Typecheck | `corepack pnpm typecheck` | PASS, exit 0 |
| Build | `corepack pnpm build` (test VAPID key) | PASS, exit 0 |
| 4.1 | `E2E_PORT=4174 corepack pnpm exec playwright test e2e/design-switch.spec.ts` (own `vite preview` on 4174, stopped after) | PASS 8/8 |

Full unit and e2e suites taken from fix-r1.md (1309/1309, 43/43, baseline compared). Verdict APPROVED; manual rows
1.3, 2.4, 3.3, 4.4 remain pending for the preview check.
