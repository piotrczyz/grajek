<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Atlas design as a selectable alternative look — increment 5 (A5: Razem and update bar)

**Plan**: context/changes/wyglad-atlas-do-wyboru/plan.md   **Scope**: increment 5 (phases 14-15)   **Date**: 2026-12-09
**Round**: 1   **Verdict**: APPROVED   **Findings**: 2

Diff: `git diff feat/wyglad-atlas-do-wyboru/1...HEAD` (stacked on increment 1), commits ed6ec73..fdc0c56.

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS |
| Pattern Consistency | PASS |
| Success Criteria | PASS |

## Scope classification
In plan AND diff (all owned by A5): `src/together/TogetherScreen.tsx`, `src/together/TogetherScreen.atlas.tsx`,
`src/together/TogetherScreen.atlas.test.tsx`, `src/together/copy.ts`, `src/pwa/UpdateBanner.tsx`,
`src/pwa/UpdateBanner.atlas.tsx`, `src/pwa/UpdateBanner.atlas.test.tsx`, `e2e/atlas/together-app.spec.ts`,
`e2e/screens/together-app.screens.ts`; `plan.md` (`## Progress` rows and the increment status only).
In diff NOT plan: none. In plan NOT diff: none. No shared file (`src/atlas/**`, `src/design-choice/**`,
`src/design/**`, `src/graj/Stepper.tsx`, existing specs) is touched.

## Checks against the user's rules
- **Poster unchanged.** `TogetherScreen.tsx` gains only `useDesign()` (with the other hooks) and the atlas
  early return placed after the last hook and handler (`TogetherScreen.tsx:158-192`); the poster JSX below is
  byte-identical. `UpdateBanner.tsx` adds one hook and one early return; the poster banner markup is
  unchanged. Existing poster tests (`TogetherScreen.test.tsx` 16, `UpdateBanner.test.tsx` 3) unchanged and green;
  `e2e/razem.spec.ts`, `e2e/update.spec.ts` and the full e2e suite green on poster.
- **No duplication.** The views compose `src/atlas` only through its barrel (`ScreenHeader`, `Art`, `BeatBar`,
  `ChoiceGroup`, `Stepper`, `Row`/`RowList`, `Notice`, `Field`/`TextInput`, `Button`, `ActionList`,
  `AtlasStatusBar`); every symbol is re-exported from `src/atlas/index.ts`. No local button/card/notice styling;
  the only utility classes are `m-0`/`mt-1`/`font-semibold` spacing on paragraphs. Atlas views are stateless
  (props + callbacks); state, session, sharing and code validation stay in the container. Texts come from
  `copy.ts`; five new atlas-only captions added there (no existing text changed).
- **Contract kept.** Heading "Razem", test ids `room-code`, `Styl-value`, `Tempo-value`, `waiting`, `chord`,
  `next-chord`, `bar`, names "Graj razem", "Dołącz ponownie", "Wróć", "Skończ", label "Masz kod?", alert text,
  deep link `#razem/<code>`; uses the atlas `Stepper`, never `src/graj/Stepper.tsx`.
- **Nothing overlays screen buttons.** The atlas update bar is `AtlasStatusBar` (inc 1): a flex child of the
  `#root` column after the scrolling frame (`atlas.css:105-120,164-173`), not positioned. See F2 for the test coverage.

## Findings
### F1 — No "Wróć" while the room plays in atlas
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: src/together/TogetherScreen.atlas.tsx:110-145
- **Detail**: The poster header carries a round "←" (name "Wróć") in every state, so a player can leave while the
  backing track plays. The atlas countdown/playing view has only "Skończ"; "Wróć" appears in setup and ended.
  This follows the atlas reference (`sync`, `ensemble` pages have no back action), the e2e contract only asks for
  "Wróć" after "Skończ", and leaving still works via "Skończ" → "Wróć" or the system back (the unmount stops the sound).
- **Fix**: none needed.
- **Decision**: ACCEPT — matches the atlas spec; no lost function.

### F2 — The update bar "never covers Skończ" step is not an A5 browser test
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: e2e/atlas/together-app.spec.ts:63-65, src/pwa/UpdateBanner.atlas.test.tsx:47-58
- **Detail**: Phase 15's goal named "update bar visible without covering Skończ" in the atlas e2e; the implementer
  left it out because a preview build cannot make a waiting service worker activate on demand. Coverage instead:
  the unit test renders the real `UpdateBanner` under atlas with a pending update and asserts the `status` strip
  is `.atlas-status-bar`, carries no `fixed` class, and "Odśwież" reloads; inc 1's `e2e/design-switch.spec.ts:88-98`
  proves in a browser that an `.atlas-status-bar` appended to `#root` stays in flow and on screen below the frame.
  Together these cover the contract: the strip is a sibling after the scrolling `<main>`, so it cannot sit over
  its buttons. No browser test shows the real banner next to a Graj session. Judged sufficient.
- **Fix**: none needed.
- **Decision**: ACCEPT — covered by the unit test plus the shared layout e2e; recorded as an `adaptation` guard.

## Success criteria
| Criterion | Command | Result |
|---|---|---|
| 14.1 | `corepack pnpm exec vitest run --reporter=json` (full suite, one run) | PASS — 417 files, 1319/1319; together 5 files, pwa 4 files, atlas tests 8 + 2 |
| 15.1 | `E2E_PORT=4187 corepack pnpm exec playwright test e2e/atlas/together-app.spec.ts e2e/razem.spec.ts e2e/update.spec.ts` (own preview on 4187) | PASS — 7/7 |
| Full e2e | `E2E_PORT=4187 corepack pnpm exec playwright test` | PASS — 45/45 |
| 15.2 | `SCREENSHOT_DIR=<scratchpad> … -c playwright.screens.config.ts e2e/screens/together-app.screens.ts` | PASS — 15/15, PNGs outside the repo, `git status --porcelain` clean |
| Build | `corepack pnpm build` (test VAPID key) | PASS |
| Typecheck | `corepack pnpm typecheck` | PASS |
| Lint | `corepack pnpm lint` | PASS (exit 0) |
| 15.3 (Manual) | screenshots vs atlas references, PR check items | pending — compared by a separate worker; 320 px not captured by the screens spec |

Port 4187 was used instead of the plan's 4177 (parallel reviewers); the preview was stopped afterwards.
No `context/architecture/model.c4` → architecture gate not applicable. Not bug mode.

## Key decisions
| Decision | Source | Reason |
|---|---|---|
| Review the code inline, no evidence subagents | Auto | 9 code files / ~630 lines, of which ~320 are tests; production code is 6 files / ~310 lines, read in full |
| Status stays `implementing` | Auto | increments 2-4 are still pending; this is not the last increment |
