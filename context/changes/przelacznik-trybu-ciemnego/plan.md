# Dark mode toggle — Implementation Plan

## Overview
Grajek gets a dark theme and a sun/moon toggle in the header of the start screen. The theme follows the system setting (`prefers-color-scheme`) until the visitor picks one; the pick is remembered on the device. The wrong theme must never flash on load. All UI work follows `context/foundation/design-system.md` ("Plakat, który gra") and reuses `src/design/` patterns (AGENTS.md).

## Current State Analysis
- Colours are CSS custom properties: `:root` sets `--poster-paper` / `--poster-ink` (`src/design/poster.css:1-4`); `.poster-app` defines the role tokens `--poster-text/surface/line/muted/highlight` (`poster.css:11-17`); Tailwind maps them with `@theme inline` (`src/index.css:9-15`). `html`/`body` paint `--poster-paper` (`index.css:18-26`), so the system-bar area follows it.
- A dark variant already exists, but only for the Graj route: `.poster-app--graj` overrides the tokens (`poster.css:29-36`) with `#2a2738` surface, `#807a96` line, `#d7d4e4` muted, `#ffc531` highlight, and `:root:has(.poster-app--graj)` makes the paper `--poster-ink` (`poster.css:6-8`). `.graj-ended` flips back to light (`poster.css:306-314`). Dograj (`poster.css:363`) and Razem (`poster.css:412`) set full-bleed paper `#2b4bff` / `#ffc531`.
- `--poster-ink` is used for three jobs: text, borders/offset shadows, and text on yellow/red fills. Dark mode cannot simply redefine it (`poster.css:82-83`, `:129-131`).
- Many colours are hard-coded: 45 hex literals in `poster.css` (e.g. `#fff` surfaces at `:144`, `:291`, `:354`, `:428`, `:444`; `#d5d3e0` staff at `:172`; `#8a86a0` at `:178`, `:388`), and Tailwind palette classes in components (`bg-white`, `text-slate-600`, `text-blue-950`, `bg-blue-900`, `bg-red-50`, ...) in `src/profile/CreateProfileScreen.tsx`, `src/pwa/UpdateBanner.tsx`, `src/practice/LogPractice.tsx`, `src/instruments/AddInstrumentForm.tsx`, `src/practice-time/PracticeTimeCard.tsx`, `src/spike-nuty/*`. `text-poster-on-paper` (`#16141f`, constant) is used 34 times, some on `bg-poster-surface` where it would be unreadable in dark.
- Headers: `.start-header` (wordmark + profile pill) at `src/start/StartScreen.tsx:53-58`; sub-screens have their own back-nav headers (`poster-screen-header`, `journal-header`).
- No theme code, no `prefers-color-scheme`, no `data-theme` anywhere. `index.html:7` has a static `<meta name="theme-color" content="#ECEBF3">`; `vite.config.ts:8` uses the same value for the manifest. `e2e/installability.spec.ts:80` expects exactly one `theme-color` meta with a hex value. No CSP in `firebase.json`.
- Persistence precedent for sync device-local flags: `localStorage` with try/catch in `src/spike-nuty/telemetry/settings.ts:3-22`. App data lives in IndexedDB (async), unsuitable for a pre-paint read. jsdom has no `matchMedia` (tests stub it, `src/push/push.test.ts:51`).

## Desired End State
- A round sun/moon button in the start-screen header. In light theme it shows a moon and is labelled "Włącz tryb ciemny"; in dark theme it shows a sun and "Włącz tryb jasny".
- First visit: theme = system setting, and it keeps following the system live. After the first press the choice is stored and wins over the system on every later visit and reload.
- `<html data-theme="light|dark">` is set before first paint (no flash), the browser `theme-color` and `color-scheme` match the theme.
- Every screen is legible and on-spec in both themes: start, dziennik (journal and its cards), profil, raport tygodnia, melodia, update banner. Graj, Dograj and Razem keep their mode identity.

### Key discoveries
- Graj's existing dark token set (`poster.css:29-36`) is the design system's `poster-dark-surface` role in use; dark mode generalises it.
- The `--poster-ink` triple use (text / edge / on-colour text) must be split into role tokens before a dark theme is possible.
- Specificity: `.poster-app--graj` (0,1,0) overrides are beaten by a `:root[data-theme='dark'] .poster-app` rule (0,3,0); route classes must be handled explicitly.

## What we're NOT doing
- No third "system" state in the UI and no settings screen; the toggle is binary.
- No toggle in sub-screen headers (Graj, Dograj, Razem, dziennik, raport); the theme set on the start screen applies everywhere.
- No change to the PWA manifest `theme_color` / `background_color` (static; stays light) or to the icons.
- No change to stored practice data, IndexedDB schema, the Functions backend or the push flow.
- No recolouring of the brand trio (`poster-red`, `poster-blue`, `poster-yellow`) or their `on-` colours.
- No Tailwind `dark:` variant and no new dependency.

## Implementation Approach
A `data-theme` attribute on `<html>` selects a token set; everything else keeps using the CSS variables the code already uses. Chosen over Tailwind's `dark:` variant because the codebase already routes all colour through variables (`index.css:9-15`), so one token swap re-themes both `poster.css` and Tailwind classes, and over `@media (prefers-color-scheme)` alone because the visitor's explicit pick must override the system.

Dark mapping (decision recorded in the brief): paper = `poster-ink` `#16141F`, surface = `poster-dark-surface` `#2A2738`, muted text = `poster-dark-muted` `#C9C5DA`, staff lines = `poster-dark-staff` `#3F3B54`, text = white, line = `#807A96` (as Graj today), highlight = `poster-yellow`; hard offset shadows become black (`0 5px #000`, as Graj today). Brand colours and their `on-` colours are unchanged. `--poster-ink` itself stays `#16141F` and means "ink on brand fills"; a new role token (`--poster-edge`) carries border/shadow colour (ink in light, `#000`/line in dark) so the poster look (2-3px borders, offset shadows) survives in dark. New dark-only tokens are added to the design-system doc's colour table.

Persistence is `localStorage` (`grajek.theme` = `light` | `dark`; absent = follow system) because the value is needed synchronously before paint; failures (blocked storage) degrade to session-only. A small inline script in `index.html` `<head>` applies the theme before the CSS, and the React theme module uses the same rule, so they cannot disagree (a unit test asserts both share the key and the rule).

Two increments, stacked: (1) theme foundation — module, dark tokens, token conversion of hard-coded colours; the dark theme is defined but nothing sets `data-theme` yet, light stays pixel-identical; (2) the switch — toggle, no-flash script, system default, e2e, design doc.

## Increments
| # | Name | Phases | Depends on | User-visible | Status | PR |
|---|---|---|---|---|---|---|
| 1 | Theme foundation: module, dark tokens, token conversion | 1-4 | — | yes | done | — |
| 2 | Header toggle, system default, no-flash, persistence | 5-6 | 1 | yes | in-progress | — |

## Critical Implementation Details
- **Rule shared by script and module.** Effective theme = stored value if it is exactly `light` or `dark`, else `matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'`. Guard every `localStorage` and `matchMedia` call (blocked storage, jsdom).
- **Apply = three writes:** `document.documentElement.dataset.theme`, `style.colorScheme`, and the single `<meta name="theme-color">` content (`#ECEBF3` light, `#16141F` dark). Keep exactly one theme-color meta (`e2e/installability.spec.ts:80`).
- **Route classes.** Graj stays dark in both themes (its `.graj-ended` light state follows the theme: dark theme keeps dark surfaces). Dograj (blue) and Razem (yellow) keep their full-bleed paper in both themes; panels inside them use dark-theme surface/text tokens only where legible (verify contrast). Write dark rules so they do not accidentally beat these overrides (e.g. `:root[data-theme='dark'] .poster-app:not(...)`, or re-assert after).
- **Live system following** only while no stored value exists; a stored pick ends it.
- **Hidden spike route** (`?spike=nuty`) must stay legible in dark (convert its few palette classes to tokens or keep it on light surfaces); it is not otherwise restyled.

## Phase 1: Theme module
### Overview
A framework-free theme store plus a React hook, unit-tested.

### Required changes
#### 1. Theme logic
- **File**: `src/theme/theme.ts`, `src/theme/theme.test.ts`, `src/theme/index.ts`
- **Goal**: Resolve, apply, persist and observe the theme.
- **Contract**: `type Theme = 'light' | 'dark'`; `THEME_KEY = 'grajek.theme'`; `readStoredTheme(): Theme | null`; `systemTheme(): Theme`; `resolveTheme(): Theme` (rule in Critical details); `applyTheme(theme)` (three writes); `setTheme(theme)` (stores, applies, notifies); `subscribeTheme(listener)` plus a `matchMedia` change listener that re-applies only while nothing is stored.
#### 2. React hook
- **File**: `src/theme/useTheme.ts`
- **Goal**: `useTheme(): { theme: Theme; toggle: () => void }` built on `useSyncExternalStore` (pattern of `src/pwa/UpdateBanner.tsx:12`).
- **Contract**: `toggle` stores the opposite of the current effective theme.

### Success criteria
#### Automated
- `pnpm vitest run src/theme` passes: stored value wins over system; invalid stored value ignored; no stored value follows system and reacts to a system change; a stored pick ignores later system changes; `setTheme` persists and sets `data-theme`, `color-scheme` and the theme-color meta; blocked `localStorage` and missing `matchMedia` do not throw.
- `pnpm typecheck && pnpm lint` passes.
#### Manual
- None.

## Phase 2: Dark token set
### Overview
Split the `--poster-ink` roles and define the dark token values under `[data-theme='dark']`. Light values stay identical.

### Required changes
#### 1. Role tokens
- **File**: `src/design/poster.css`, `src/index.css`
- **Goal**: Add `--poster-edge` (border/offset-shadow colour) and the dark-only values for paper, text, surface, line, muted, highlight, staff-line and rest-note colours; point `html`/`body` paper and `color-scheme` at them; expose new tokens to Tailwind in `@theme inline` where components need them.
- **Contract**: With `data-theme` absent or `light`, every computed colour is unchanged. With `data-theme='dark'` on `<html>`, `--poster-paper`=`#16141F`, `--poster-surface`=`#2A2738`, `--poster-muted`=`#C9C5DA`, `--poster-text`=`#FFFFFF`, `--poster-line`=`#807A96`, `--poster-highlight`=`#FFC531`, `--poster-ink` still `#16141F`. Route-class behaviour per Critical details.

### Success criteria
#### Automated
- `pnpm build` passes.
- `pnpm test` passes (no regression).
#### Manual
- With `data-theme="dark"` set by hand in devtools, the start screen shows ink paper, `#2A2738` panels, visible borders and shadows; with it removed nothing differs from before the change.

## Phase 3: Convert hard-coded colours in CSS
### Overview
Replace literal colours in `poster.css` that must change in dark with tokens carrying the same light value.

### Required changes
#### 1. Hex literals to tokens
- **File**: `src/design/poster.css`
- **Goal**: Surfaces (`#fff`), staff lines (`#d5d3e0`), rest notes and dashed borders (`#8a86a0`, `#bd371e`), `border/box-shadow: var(--poster-ink)` edges, `#7d651e` staff on the yellow card and similar become tokens (`--poster-surface`, `--poster-edge`, new `--poster-staff`, `--poster-subtle`). Literals that are intentionally constant (text on brand fills such as `.start-tile-record` white on blue, Graj/Dograj/Razem overrides) stay.
- **Contract**: Every remaining hex in `poster.css` is either inside a token definition or a documented brand-fill constant; light render unchanged.

### Success criteria
#### Automated
- `pnpm build && pnpm test` passes.
- `pnpm exec playwright test e2e/theme-dark.spec.ts` passes: with `data-theme='dark'` forced on `<html>` before load, the start, `#dziennik` (with a created profile), `#profil` and `#raport` screens have no visible text node with contrast below 4.5:1 against its effective background (computed styles, ancestors walked past transparent backgrounds).
#### Manual
- Start screen at 390 px in dark (forced) shows staff lines, week notes, today marker and rest notes visibly, not lost in the paper.

## Phase 4: Convert hard-coded colours in components
### Overview
Make components theme-safe: Tailwind palette classes and constant-ink classes on themed surfaces become token classes.

### Required changes
#### 1. Tailwind classes to tokens
- **File**: `src/profile/CreateProfileScreen.tsx`, `src/profile/ProfileScreen.tsx`, `src/practice/*.tsx`, `src/instruments/*.tsx`, `src/practice-time/PracticeTimeCard.tsx`, `src/played-minutes/PlayedMinutesCard.tsx`, `src/month/MonthCard.tsx`, `src/reminder/ReminderDays.tsx`, `src/weekly-goal/WeeklyGoalCard.tsx`, `src/badges/BadgesCard.tsx`, `src/push/NotificationsPanel.tsx`, `src/pwa/UpdateBanner.tsx`, `src/App.tsx`, `src/spike-nuty/SpikeScreen.tsx`, `src/spike-nuty/DiagnosticsPanel.tsx` (touch only the files that need it)
- **Goal**: `bg-white`, `text-slate-*`, `text-blue-950`, `bg-blue-*`, `bg-red-*`, `border-red-*` and `text-poster-on-paper` used on `bg-poster-surface` or paper become `bg-poster-surface`, `text-poster-ink` (the themed text role), `text-poster-muted`, `border-poster-line`; error and alert styling gets a token pair legible in both themes. `text-poster-on-paper` stays only on `bg-poster-yellow`/red/blue fills.
- **Contract**: No Tailwind palette colour class (`bg-white`, `text-slate-*`, `bg-blue-*`, `bg-red-*`, `bg-amber-*`, `text-blue-*`) remains in `src/` outside tests, except as documented brand-fill constants. Light render unchanged; existing unit tests keep passing (update class-based assertions only if a class name is asserted).

### Success criteria
#### Automated
- `grep -rnE "\b(bg-white|text-slate-[0-9]+|text-blue-[0-9]+|bg-blue-[0-9]+|bg-red-[0-9]+|border-red-[0-9]+|bg-amber-[0-9]+)\b" src --include=*.tsx --exclude=*.test.tsx` returns nothing.
- `pnpm test && pnpm lint && pnpm typecheck && pnpm build` passes.
- `pnpm exec playwright test e2e/theme-dark.spec.ts` still passes.
#### Manual
- Dziennik, profil and the update bar viewed in forced dark at 390 px and 320 px: readable, visible focus ring, no white boxes.

## Phase 5: Header toggle, system default and no-flash
### Overview
Switch the feature on: the button, the pre-paint script, wiring.

### Required changes
#### 1. Toggle component
- **File**: `src/theme/ThemeToggle.tsx`, `src/theme/ThemeToggle.test.tsx`, `src/theme/copy.ts`, `src/theme/index.ts`
- **Goal**: Round 44 px button (pattern of `.poster-back`, `poster.css:62-69`) with inline sun/moon SVGs (`aria-hidden`, `currentColor`, style of `ModeIcon`, `StartScreen.tsx:11`). Shows the icon of the theme it switches to. Visible focus via existing `.poster-app :is(button...):focus-visible` rule; state change at 100 ms ease-out, nothing animated otherwise (so `prefers-reduced-motion` is unaffected).
- **Contract**: `<ThemeToggle />`, `aria-label` from `copy.ts`: `Włącz tryb ciemny` (light active) / `Włącz tryb jasny` (dark active); `type="button"`; click calls `useTheme().toggle`.
#### 2. Header placement and style
- **File**: `src/start/StartScreen.tsx`, `src/design/poster.css`
- **Goal**: Put the toggle in `.start-header` next to the profile pill, `.poster-theme-toggle` class in `poster.css`; header must not overflow at 320 px with a long pill (allow the pill to shrink/ellipsize).
- **Contract**: Existing start-screen tests and e2e selectors keep working.
#### 3. No-flash script and meta
- **File**: `index.html`, `src/main.tsx`
- **Goal**: Inline classic script in `<head>` before any stylesheet applies the shared rule (data-theme, color-scheme, theme-color); `main.tsx` calls the module's `initTheme()` (attach the system listener) before render.
- **Contract**: Same key and rule as `src/theme/theme.ts`; a unit test reads `index.html` and asserts the script contains `THEME_KEY` and that evaluating it in jsdom for stored/unstored/system cases yields the same `data-theme` as `resolveTheme()`.

### Success criteria
#### Automated
- `pnpm vitest run src/theme src/start` passes (toggle renders correct label per theme, click flips theme and persists, start screen contains the toggle in its header).
- `pnpm test && pnpm lint && pnpm typecheck && pnpm build` passes.
#### Manual
- Toggle at 390 px and 320 px in both themes: visible, 44 px target, focus ring visible, header not overflowing; icon matches the next action.

## Phase 6: End-to-end proof and design-system doc
### Overview
Prove default, persistence and no-flash in a real browser; document the dark tokens.

### Required changes
#### 1. e2e
- **File**: `e2e/theme.spec.ts`
- **Goal**: Cover: `colorScheme: 'dark'` context → `html[data-theme=dark]` with no stored value; `colorScheme: 'light'` → light; click toggle flips theme and survives reload and offline reload (`context.setOffline`, pattern of `e2e/profile.spec.ts`); stored choice beats the opposite system setting; no flash: with the app module script aborted via `page.route`, `data-theme` is already correct after `domcontentloaded`; single `theme-color` meta follows the theme; navigating start → Graj → back keeps the theme.
- **Contract**: Runs on the existing `mobile-chromium` project; no network dependence.
#### 2. Design system doc
- **File**: `context/foundation/design-system.md`
- **Goal**: Document the dark theme: token table additions (edge, staff, subtle, dark values), the rule that Graj/Dograj/Razem keep mode identity, the toggle pattern in the components table, and one line in the pre-delivery checklist to check both themes.
- **Contract**: Dark values match `poster.css`; frontmatter untouched.

### Success criteria
#### Automated
- `pnpm exec playwright test e2e/theme.spec.ts e2e/installability.spec.ts` passes.
- `pnpm test:e2e` passes (full suite once; a browser or server that will not start is `SKIPPED` per rs-core §11).
- `grep -q "tryb ciemny\|Tryb ciemny\|dark" context/foundation/design-system.md` succeeds.
#### Manual
- PR summary lists the "Sprawdzenie przed oddaniem zmiany UI" result: both themes at 390 px and a narrower screen, contrast, focus, no motion beyond 100 ms state change; with screenshots of start (light/dark) and dziennik (dark).

## Testing Strategy
- Vitest + Testing Library (jsdom, `matchMedia` stubbed per test): theme logic, toggle, start screen, inline-script/module parity.
- Playwright e2e on `mobile-chromium`: default from system, persistence incl. offline reload, no flash, contrast smoke in forced dark.
- Manual: visual pass in both themes on every screen at 390 px and 320 px.

## Performance Notes
The inline script is a few lines and blocks nothing; no new network requests, no new dependency.

## References
- Issue: `context/changes/przelacznik-trybu-ciemnego/change.md`; design standard `context/foundation/design-system.md`; tokens `src/design/poster.css`, `src/index.css`; precedent `src/spike-nuty/telemetry/settings.ts`.

## Progress

### Phase 1: Theme module
#### Automated
- [x] 1.1 `pnpm vitest run src/theme` passes: stored value wins over system; invalid stored value ignored; no stored value follows system and reacts to a system change; a stored pick ignores later system changes; `setTheme` persists and sets `data-theme`, `color-scheme` and the theme-color meta; blocked `localStorage` and missing `matchMedia` do not throw. — bccb29c
- [x] 1.2 `pnpm typecheck && pnpm lint` passes. — bccb29c
#### Manual
- [ ] 1.3 None.

### Phase 2: Dark token set
#### Automated
- [x] 2.1 `pnpm build` passes. — 3229142
- [x] 2.2 `pnpm test` passes (no regression). — 3229142
#### Manual
- [ ] 2.3 With `data-theme="dark"` set by hand in devtools, the start screen shows ink paper, `#2A2738` panels, visible borders and shadows; with it removed nothing differs from before the change.

### Phase 3: Convert hard-coded colours in CSS
#### Automated
- [x] 3.1 `pnpm build && pnpm test` passes. — ce81e98
- [ ] 3.2 `pnpm exec playwright test e2e/theme-dark.spec.ts` passes: with `data-theme='dark'` forced on `<html>` before load, the start, `#dziennik` (with a created profile), `#profil` and `#raport` screens have no visible text node with contrast below 4.5:1 against its effective background (computed styles, ancestors walked past transparent backgrounds).
#### Manual
- [ ] 3.3 Start screen at 390 px in dark (forced) shows staff lines, week notes, today marker and rest notes visibly, not lost in the paper.

### Phase 4: Convert hard-coded colours in components
#### Automated
- [x] 4.1 `grep -rnE "\b(bg-white|text-slate-[0-9]+|text-blue-[0-9]+|bg-blue-[0-9]+|bg-red-[0-9]+|border-red-[0-9]+|bg-amber-[0-9]+)\b" src --include=*.tsx --exclude=*.test.tsx` returns nothing. — dd8f19f
- [x] 4.2 `pnpm test && pnpm lint && pnpm typecheck && pnpm build` passes. — dd8f19f
- [ ] 4.3 `pnpm exec playwright test e2e/theme-dark.spec.ts` still passes.
#### Manual
- [ ] 4.4 Dziennik, profil and the update bar viewed in forced dark at 390 px and 320 px: readable, visible focus ring, no white boxes.

### Phase 5: Header toggle, system default and no-flash
#### Automated
- [x] 5.1 `pnpm vitest run src/theme src/start` passes (toggle renders correct label per theme, click flips theme and persists, start screen contains the toggle in its header). — 7945377
- [x] 5.2 `pnpm test && pnpm lint && pnpm typecheck && pnpm build` passes. — 7945377
#### Manual
- [ ] 5.3 Toggle at 390 px and 320 px in both themes: visible, 44 px target, focus ring visible, header not overflowing; icon matches the next action.

### Phase 6: End-to-end proof and design-system doc
#### Automated
- [ ] 6.1 `pnpm exec playwright test e2e/theme.spec.ts e2e/installability.spec.ts` passes.
- [ ] 6.2 `pnpm test:e2e` passes (full suite once; a browser or server that will not start is `SKIPPED` per rs-core §11).
- [x] 6.3 `grep -q "tryb ciemny\|Tryb ciemny\|dark" context/foundation/design-system.md` succeeds. — 53cb419
#### Manual
- [ ] 6.4 PR summary lists the "Sprawdzenie przed oddaniem zmiany UI" result: both themes at 390 px and a narrower screen, contrast, focus, no motion beyond 100 ms state change; with screenshots of start (light/dark) and dziennik (dark).
