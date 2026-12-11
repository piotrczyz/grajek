<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Dark mode toggle — increment 1 (theme foundation)

**Plan**: context/changes/przelacznik-trybu-ciemnego/plan.md   **Scope**: increment 1 (phases 1-4)   **Date**: 2026-12-11
**Round**: 1   **Verdict**: APPROVED   **Findings**: 5 (0 CRITICAL, 0 WARNING, 5 OBSERVATION)

Base: `origin/main` (local `main` is stale; `git diff origin/main...HEAD`). Code diff: 14 code files, ~456 added / 51 removed lines outside `context/`; reviewed directly (no evidence subagents).

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS (no `context/architecture/model.c4`; gate not applicable) |
| Pattern Consistency | PASS |
| Success Criteria | PASS (build, lint, typecheck, unit tests, grep); e2e 3.2 and 4.3 SKIPPED (no Playwright chromium in this environment) |

## Success criteria run (round 1)
| Row | Command | Result |
|---|---|---|
| 1.1 | `pnpm vitest run` (full suite, json reporter) | PASS: 1235 tests, 0 failed (includes `src/theme`) |
| 1.2 / 4.2 | `pnpm typecheck`, `pnpm lint` | PASS (no output, exit 0) |
| 2.1 / 3.1 / 4.2 | `pnpm build` | PASS (vite + PWA generateSW, 24 precache entries) |
| 2.2 / 3.1 / 4.2 | `pnpm test` | PASS (same run as 1.1) |
| 4.1 | palette-class `grep` | PASS: no match (exit 1). A wider sweep (`bg/text/border-<any palette colour>`) finds only `text-white` on spike action buttons, which sit on constant `spike-*` fills. |
| 3.2 / 4.3 | `pnpm exec playwright test e2e/theme-dark.spec.ts` | SKIPPED: `browserType.launch: Executable doesn't exist ... chrome-headless-shell` (retried once; environment, not the change). Spec was read: contrast walker (canvas colour parse, ancestor walk, gradients skipped) is sound; it has never been run, so it is unproven until a browser is available (increment 2 runs the full suite, 6.2). |
| Manual 2.3, 3.3, 4.4 | needs a browser | pending (see guards) |

Hand check of the dark token contrast (WCAG ratio, computed from the hex values): white on ink 18.2, white on surface 14.5, muted `#C9C5DA` on surface 8.6, on ink 10.8, yellow on ink 11.5, ink on yellow 11.5, ink on red 5.5, line `#807A96` on ink 4.5 (non-text needs 3), subtle `#8A86A0` on ink 5.2. All text pairs clear 4.5:1.

## Findings
### F1 — Black edge and offset shadows are almost invisible on the dark paper
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Pattern Consistency
- **Location**: `src/design/poster.css:62-70` (`--poster-edge: #000`), `.poster-action`, `.start-play`, `.start-tile`
- **Detail**: In dark, `--poster-edge` `#000` on paper `#16141F` is 1.15:1, so the 3 px border and the hard offset shadow of buttons and tiles all but vanish; only the coloured fill carries the shape. This is exactly the plan's mapping ("shadows become black, as Graj today") and the brief's recorded decision, so it is not drift, but manual criterion 2.3 ("visible borders and shadows") is likely not met literally. Graj has the same look today.
- **Fix**: None now; judge on screenshots when the toggle exists (increment 2). If rejected, point `--poster-edge` at `--poster-line` in dark.
- **Decision**: ACCEPT — matches brief Key decisions row "Dark mapping" (shadows black, as Graj). Carried as `decision-to-verify`.

### F2 — Light render of the update bar changes slightly
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Plan Adherence
- **Location**: `src/pwa/UpdateBanner.tsx:20-25`
- **Detail**: Plan says "light render unchanged", but removing `text-blue-950` / `bg-amber-300` (required by criterion 4.1) moves the text from `#172554` to ink `#16141F`, the button from `#FCD34D` to brand yellow `#FFC531`, and adds a 2 px line border. Intended consequence of the palette-class ban; the new colours are the design-system ones.
- **Fix**: None.
- **Decision**: ACCEPT — follows from plan Phase 4 contract (palette classes become tokens); closer to the design system.

### F3 — Decorative day-picker line becomes near-invisible in dark
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Pattern Consistency
- **Location**: `src/practice/LogPractice.tsx:139`
- **Detail**: `bg-white/30` became `bg-poster-surface/30`: identical in light, but in dark it is `#2A2738` at 30% over ink, effectively invisible. The line only connects the day buttons and carries no information.
- **Fix**: Optionally use `bg-poster-line/30` for a line that shows in both themes.
- **Decision**: ACCEPT — decorative, no legibility loss; revisit with the dark screenshots in increment 2.

### F4 — `--poster-accent` token is defined but not used
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Scope Discipline
- **Location**: `src/design/poster.css:32,67`, `src/index.css:31`
- **Detail**: `--poster-accent` (blue in light, yellow in dark) and `--color-poster-accent` have no consumer in `src/`. Harmless, but dead token surface in the design layer.
- **Fix**: Use it in increment 2 or remove it.
- **Decision**: ACCEPT — inert, no behaviour impact; keep unless increment 2 has no use for it.

### F5 — Contrast e2e spec has never run
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Success Criteria
- **Location**: `e2e/theme-dark.spec.ts`
- **Detail**: Rows 3.2 and 4.3 are SKIPPED in this environment (also by the implementer). The spec's selectors (`.start-play`, the profile label, `Gotowe`, `Dziennik` heading) were not exercised, so a selector error would only appear in CI or increment 2. Dograj and Razem panels are not covered by the spec (brief already notes it).
- **Fix**: Run it where Chromium is installed; increment 2 runs the full e2e suite (6.2).
- **Decision**: ACCEPT — environment limitation (rs-core §11); `e2e-skipped` guard raised.

## Plan adherence notes
- Phases 1-4 match the plan: `src/theme` module, hook and tests; `--poster-edge/-staff/-subtle` role tokens and dark set; `.graj-ended` light state only outside dark; Dograj/Razem root paper rules (`poster.css:396`, `:445`) come after the dark root rule at equal specificity, so they keep their identity; the dark role-token rule excludes the three mode classes with `:not(...)`.
- Remaining hex literals in `poster.css` are inside token definitions or in Graj/Dograj/Razem/Together rules and the yellow card staff, as the header comment documents.
- Spike route: converted to a self-contained light island (`--color-spike-*`, `[color-scheme:light]`), one of the two options the plan allowed.
- Inert in this increment as planned: nothing sets `data-theme` yet, so the shipped light UI is unchanged apart from F2.
- No file outside the plan's scope was touched (only `context/` and planned code files).

## Manual criteria (pending, from diff evidence only)
- 2.3 dark token set by hand: token values match the plan (`#16141F` paper, `#2A2738` surface, `#807A96` line, `#C9C5DA` muted, `#FFC531` highlight). Visual check pending.
- 3.3 staff lines, week notes, today marker, rest notes: converted to `--poster-staff/-text/-highlight/-subtle` (diff evidence at `poster.css:204-210`); staff `#3F3B54` on ink is 1.7:1 (decorative, matches the design-system staff role). Visual check pending.
- 4.4 dziennik, profil, update bar at 390/320 px: inputs and update bar now use `bg-poster-surface` / `text-poster-ink`; focus ring unchanged. Visual check pending.
- Increment 2 owns 5.3, 6.4.

## UI pre-delivery check (design-system.md "Sprawdzenie przed oddaniem zmiany UI"), increment 1
- Colours by role: checked from the diff; neutral surfaces, text, lines, staff and edges go through role tokens, brand fills keep ink or white text.
- Typography, spacing, shadows, Polish copy: no copy, font or spacing change in the diff; shadow colour handled in F1.
- 390 px / narrower screen, visible focus, screenshots: not checked (no browser available; manual rows pending). No animation changed, so `prefers-reduced-motion` is not affected.
- Contrast: hand-computed above; e2e contrast check SKIPPED.

## Guards
- `e2e-skipped`: 3.2, 4.3 (Playwright chromium revision missing).
- `manual-pending`: 2.3, 3.3, 4.4.
- `decision-to-verify`: dark edge/shadow colour is black as on Graj (F1).
