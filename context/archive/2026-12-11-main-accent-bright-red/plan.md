# Change the main accent color of the page to bright red — Implementation Plan

## Overview
**Path**: fast
Replace the Cynober accent `--poster-red` (#ff4b2b) with a pure bright red (#ff1f1f) in the shared poster styles, move the dark highlight tone (#bd371e) to a matching dark red (#c40000), and update the design system document.
Out of scope: PWA icons (`public/icon.svg` and the generated PNGs), blue/yellow accents, layout and typography.

## Key decisions
| Decision | Choice | Why | Source |
|---|---|---|---|
| Fast path gate 2 | Passes: 1 file outside `context/` (`src/design/poster.css`), 1 phase, no migration, contract, dependency or security change | `src/design/poster.css:16` is the single token; every use goes through `var(--poster-red)` (lines 88, 133, 223, 279, 299, 403, 448, 459); no component hardcodes the hex | Auto |
| Research and framing | Skipped | Issue names one change; the token is in one place | Auto |
| New accent value | `#ff1f1f` | Pure bright red; ink text on it (`on-poster-red` #16141F, "Graj" button, 1.55rem 800) has contrast 4.74:1 (AA normal text; old #ff4b2b was 5.45:1), white would be only 3.84:1 so ink stays | Auto |
| Highlight tone `--poster-highlight` / `.week-staff-today` | Follow the accent: `#bd371e` -> `#c40000` | It is the dark tone of the same Cynober family (focus outline `poster.css:46`, today ring, selection borders); left orange-red it would clash with the new red; contrast on paper #ECEBF3 is 5.30:1 (was 4.76:1), on white 6.27:1 | Auto |
| PWA icons | Not changed | `public/icon.svg` is a source for five generated PNGs plus favicon (binary files, beyond gate 2) and the issue says "of the page"; flagged for the client | Auto |
| Share card (`src/progress-card/renderCard.ts`) | Not changed | Uses amber `#fcd34d`, not the red accent | Auto |

## Increments
| # | Name | Phases | Depends on | User-visible | Status | PR |
|---|---|---|---|---|---|---|
| 1 | Bright red main accent | 1 | — | yes | in-progress | — |

## Phase 1: Bright red main accent
### Overview
The accent is one CSS custom property; the highlight tone is a related hardcoded value in three places.

### Required changes
#### 1. Poster tokens
- **File**: `src/design/poster.css`, `context/foundation/design-system.md`
- **Goal**: `--poster-red` is `#ff1f1f`; `#bd371e` becomes `#c40000` (lines 15, 177, 312); the design system lists `poster-red: "#FF1F1F"` and the highlight note stays consistent
- **Contract**: no other style, class or token changes; ink remains the text colour on red

### Success criteria
#### Automated
- `grep -q -- '--poster-red: #ff1f1f;' src/design/poster.css` exits 0
- `! grep -rqiE 'ff4b2b|bd371e' src context/foundation/design-system.md` exits 0
- `pnpm lint && pnpm typecheck` exits 0
- `pnpm test` exits 0
#### Manual
- At 390px the "Graj" button, the "Zagrałem!" button and the start circle show bright red with readable ink text

## Progress

### Phase 1: Bright red main accent
#### Automated
- [x] 1.1 `grep -q -- '--poster-red: #ff1f1f;' src/design/poster.css` exits 0 — 15a05fe
- [x] 1.2 `! grep -rqiE 'ff4b2b|bd371e' src context/foundation/design-system.md` exits 0 — 15a05fe
- [x] 1.3 `pnpm lint && pnpm typecheck` exits 0 — 15a05fe
- [x] 1.4 `pnpm test` exits 0 — 15a05fe
#### Manual
- [ ] 1.5 At 390px the "Graj" button, the "Zagrałem!" button and the start circle show bright red with readable ink text
