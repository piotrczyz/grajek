<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Dark mode toggle — increment 2 (header toggle, system default, no-flash)

**Plan**: context/changes/przelacznik-trybu-ciemnego/plan.md   **Scope**: increment 2 (phases 5-6)   **Date**: 2026-12-11
**Round**: 1   **Verdict**: APPROVED   **Findings**: 4 (0 CRITICAL, 0 WARNING, 4 OBSERVATION)

Base: `feat/przelacznik-trybu-ciemnego/1` (`git diff feat/przelacznik-trybu-ciemnego/1...HEAD`). Code diff: 12 code files, about 330 added / 14 removed lines; reviewed directly (no evidence subagents; a stacked PR carries only this part).

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS (no `context/architecture/model.c4`; gate not applicable) |
| Pattern Consistency | PASS |
| Success Criteria | PASS for everything runnable; e2e 6.1 / 6.2 (and carried 3.2 / 4.3) SKIPPED, no Playwright chromium |

## Success criteria run
| Row | Command | Result |
|---|---|---|
| 5.1 | `pnpm vitest run src/theme src/start` (within the full run) | PASS |
| 5.2 | `pnpm vitest run` full suite (json reporter), `pnpm typecheck`, `pnpm lint`, `pnpm build` | PASS: 1248 tests, 0 failed; typecheck, lint exit 0; build ok (24 precache entries) |
| 6.1 | `pnpm exec playwright test e2e/theme.spec.ts e2e/installability.spec.ts` | SKIPPED: browser executable missing (retried once, not debugged) |
| 6.2 | `pnpm test:e2e` | SKIPPED: same cause, not retried again |
| 6.3 | `grep -q "tryb ciemny\|Tryb ciemny\|dark" context/foundation/design-system.md` | PASS |
| 3.2 / 4.3 | `e2e/theme-dark.spec.ts` (carried from increment 1) | SKIPPED: same cause |

The specs were read, not run: `e2e/theme.spec.ts` covers system dark and light default, stored pick beating the opposite system setting, live system following until a pick, single `theme-color` meta, 44 px target and no overflow at 320 px, reload online and offline, no flash with all `*.js` aborted, and the theme surviving start to Graj and back. The assertions match the implementation (labels from `copy.ts`, `#16141F` / `#ECEBF3`, `data-theme`, key `grajek.theme`). They are unproven until a browser is available.

## Findings
### F1 — e2e proof of this increment has never run
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: `e2e/theme.spec.ts`, `e2e/theme-dark.spec.ts`
- **Detail**: No browser in this environment; the unit tests cover the module, toggle, header placement and inline-script/module parity (`src/theme/inlineScript.test.ts` runs the real `index.html` script against `resolveTheme()` for six stored/system cases and blocked storage). Offline reload and flash behaviour are only asserted in e2e.
- **Fix**: Run `pnpm test:e2e` where Chromium is installed (CI).
- **Decision**: ACCEPT — environment limitation (rs-core §11); `e2e-skipped` guard raised.

### F2 — 320 px overflow test uses the short "Utwórz profil" pill
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: `e2e/theme.spec.ts:81-89`, `src/design/poster.css:183-189`
- **Detail**: The plan asks the header not to overflow with a long profile pill. The CSS handles it (pill `min-width: 0`, `overflow-wrap: anywhere`, toggle `flex: 0 0 44px`), but the e2e never creates a profile with a long name, so the claim is checked only by manual 5.3.
- **Fix**: None required; check by hand on the preview with a long name at 320 px.
- **Decision**: ACCEPT — covered by manual criterion 5.3 and the QA brief.

### F3 — Dark edge and shadow colour is still black (carried from increment 1)
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Pattern Consistency
- **Location**: `src/design/poster.css` (`--poster-edge: #000` in dark)
- **Detail**: Black on the dark paper is 1.15:1, so thick outlines and hard shadows of buttons and tiles barely show; the new toggle itself uses `--poster-line` and is clearly visible. With the toggle now present the client can judge it. Brief Key decisions row "Dark mapping" records black deliberately.
- **Fix**: If the client wants it, point `--poster-edge` at `--poster-line` in dark.
- **Decision**: ACCEPT — recorded trade-off; stated as a question in the PR summary (`decision-to-verify`).

### F4 — `--poster-accent` still unused
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Scope Discipline
- **Location**: `src/design/poster.css:32,67`, `src/index.css:31`
- **Detail**: Increment 1's F4 stands: no consumer, inert.
- **Fix**: Remove in a later cleanup if still unused.
- **Decision**: ACCEPT — harmless.

## Plan adherence notes
- Phase 5: toggle (`src/theme/ThemeToggle.tsx`) is a 44 px round button, `type="button"`, label names the action, icon is the theme it switches to, `aria-hidden` SVGs with `currentColor`, 100 ms colour transition only (no motion, `prefers-reduced-motion` unaffected). Placed in `.start-header-actions` next to the pill. Inline `<head>` script precedes the module entry, uses key `grajek.theme` and the shared rule, sets data-theme, color-scheme and the single theme-color meta; `initTheme()` is called in `src/main.tsx` before render.
- The Graj/Dograj/Razem screens have no toggle (plan: NOT doing), and the toggle is present on the start screen only.
- `e2e/theme-dark.spec.ts` now forces dark through the stored pick instead of a hand-set attribute, which is the realistic path now that the script exists.
- Phase 6: design-system doc gained the dark-theme section, token table (values match plan and `poster.css`), toggle row in the components table and the both-themes checklist line; frontmatter untouched.
- Plan state: Progress rows 5.1, 5.2, 6.3 are `[x]` with SHAs. Rows 3.2, 4.3, 6.1, 6.2 stay `[ ]` (e2e not runnable here), so `change.md` stays `implementing`: the `impl_reviewed` write requires status `implemented`.
- No files outside the plan touched.

## UI pre-delivery check (design-system.md "Sprawdzenie przed oddaniem zmiany UI"), from diff evidence
- Colours by role, both themes: toggle uses `--poster-line`, `--poster-surface`, `--poster-text`; no literal colours added in the diff. Dark values hand-computed in increment 1 clear 4.5:1 for all text pairs; toggle border `#807A96` on `#16141F` is 4.5:1 (non-text needs 3).
- Typography, spacing, shadows, Polish copy: copy is "Włącz tryb ciemny" / "Włącz tryb jasny"; no new type or spacing tokens.
- Focus: the start header sits inside `.poster-app`, so the existing `:focus-visible` rule applies to the button (`poster.css:77`); not seen on screen.
- Motion: 100 ms colour transition only.
- 390 px and narrower, screenshots: NOT checked (no browser). Pending manual 5.3 and 6.4; the QA brief asks for them on the preview.

## Guards
- `e2e-skipped`: 3.2, 4.3, 6.1, 6.2 (Playwright chromium executable missing).
- `manual-pending`: 2.3, 3.3, 4.4, 5.3, 6.4.
- `decision-to-verify`: dark edge/shadow colour black as on Graj (F3).
