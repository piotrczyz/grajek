<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Change the main accent color of the page to bright red

**Plan**: context/changes/main-accent-bright-red/plan.md   **Scope**: increment 1 (phase 1)   **Date**: 2026-12-11
**Round**: 1   **Verdict**: APPROVED   **Findings**: 1

Base: `origin/main` (local `main` is stale; diff taken against `origin/main...HEAD`). Fast-path plan; gate 2 re-checked: 2 non-context files (`src/design/poster.css`, `context/foundation/design-system.md`), one phase, no migration/contract/dependency change. Passes.

## Verdicts
| Dimension | Verdict |
|---|---|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | PASS |
| Architecture | PASS (no `context/architecture/` model) |
| Pattern Consistency | PASS |
| Success Criteria | PASS (1 Manual pending) |

## Evidence
- Diff: `src/design/poster.css:15-16` (`--poster-highlight` #c40000, `--poster-red` #ff1f1f), `:177` (`.week-staff-today` border), `:312` (dark-scope `--poster-highlight`); `context/foundation/design-system.md:35` (`poster-red: "#FF1F1F"`). Matches the plan's three hex sites; all other uses go through `var(--poster-red)` (lines 88, 133, 223, 279, 299, 403, 448, 459).
- 1.1 `grep -q -- '--poster-red: #ff1f1f;' src/design/poster.css`: PASS
- 1.2 `! grep -rqiE 'ff4b2b|bd371e' src context/foundation/design-system.md`: PASS
- 1.3 `pnpm lint && pnpm typecheck`: PASS (eslint, `tsc -b` clean)
- 1.4 `pnpm test`: PASS (1224 passed)
- Contrast recomputed (WCAG): ink #16141F on #ff1f1f 4.74:1 (AA normal text), white on #ff1f1f 3.84:1 (so ink stays), #c40000 on paper #ECEBF3 5.30:1, on white 6.27:1. Matches the plan's figures.
- 1.5 Manual (390px buttons/start circle): no browser run here; the change is colour-only through one token. Pending for the preview.

## Findings
### F1 — App icon still uses the old orange-red
- **Severity**: OBSERVATION
- **Impact**: LOW
- **Dimension**: Scope Discipline
- **Location**: `public/icon.svg` (still contains #ff4b2b)
- **Detail**: The plan deliberately leaves PWA icons (SVG source plus five generated PNGs and favicon) out: binary files beyond fast-path gate 2, and the issue says "of the page". The installed icon will keep the old tone until changed.
- **Fix**: none in this increment; surfaced to the client as a decision.
- **Decision**: ACCEPT — recorded in plan Key decisions ("PWA icons"); `decision-to-verify` guard raised.
