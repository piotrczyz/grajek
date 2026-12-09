# Atlas design as a selectable alternative look — Implementation Plan

## Overview
Grajek gets a second, user-selectable look: the atlas design (`design/grajek-ekrany.html`, stage-1
groups only) next to the current poster design, which stays the default and is not restyled. The
choice is made in the journal, applies at once without a reload, and is remembered on the device;
a missing or unknown stored value means poster. Logic, copy, storage, routing and behaviour stay
single: each screen keeps its one container and gains an atlas view behind a design switch.

## Current State Analysis
The full mapping of the poster design (screens, patterns, tokens, globals, test contracts) is in
`design-map.md` (this folder). Load-bearing points:
- Poster has no React kit: `src/design/poster.css` classes + Tailwind utilities with `@theme` poster
  tokens (`src/index.css:5-17`); tokens exist only inside `.poster-app` (`poster.css:1-12`).
- Two frames: `StartShell.tsx:47` (`<main key={route} className="poster-app poster-app--<route>">`)
  and `App.tsx:56` (journal `<main>`); `UpdateBanner` sits outside both.
- Unscoped globals in `src/index.css:19-30` (root font size, blue body, `overflow:hidden`) and
  `.poster-route` rules not scoped under `.poster-app`.
- Screens hold their state themselves (GrajScreen 5 useState, DograjScreen ~20, MelodyCheckScreen 7
  plus inline mic logic, TogetherScreen 9; journal cards 1-8 each); session machines already live in
  `graj/session.ts`, `dograj/session.ts`, `together/session.ts`.
- Storage: `profile` object store holds the profile under key `current` (`profileStore.ts:147`) and
  the weekly goal under key `weeklyGoal` (documented `profileStore.ts:9-11`): one more fixed key needs
  no migration (`src/storage/migrations.ts` rule: additive only).
- `playwright.config.ts:3` hardcodes `PORT = 4173`; `webServer.command` is `pnpm build && pnpm preview`
  with `reuseExistingServer` outside CI.
- The approved atlas shared layer on `feat/nowy-wyglad-ekranow/1` (`src/ui/**`, ~23 components with
  tests, README catalogue, `e2e/screens/capture.ts`, `playwright.screens.config.ts`,
  `e2e/design-smoke.spec.ts`) was written against `d22b592`; its CSS is global (`@theme` names
  `--color-ink`, `--color-paper`, `--color-line`, `--color-brand`, `--font-sans`; unscoped `html`,
  `body`, `:focus-visible`, `button:disabled` rules; generic `[data-mode]`). Branches /3, /4, /5 hold
  approved atlas screen work cut from the same old base; main changed those screens heavily since
  (`StartScreen` 126, `GrajScreen` 169, `DograjScreen` 188, `TogetherScreen` 107 changed lines), and
  /2 (start + journal) ended REJECTED in round 1.

## Desired End State
- First start (nothing stored): the app looks exactly as on main today.
- The journal shows a "Wygląd aplikacji" choice (Plakat / Atlas). Choosing Atlas re-renders the
  current page in the atlas look at once: no reload, the journal stays mounted, an open log panel or
  a typed value stays. The choice survives a reload; an unknown stored value shows poster.
- In atlas, every stage-1 screen (start, weekly report, journal and profile creation, Graj, snapshot,
  melody check, Dograj się, Razem, update bar) uses the atlas presentation; the flows, texts, roles,
  names and test ids are the same as in poster, so the existing e2e specs pass in both designs.
- Atlas styling never leaks into poster: poster computed styles are unchanged with the atlas CSS
  loaded.

### Key discoveries
- Only the journal can switch the design (the selector lives there), so state preservation is a
  contract of the shell frame and the journal composition; other screens only need to render the
  design current when they mount (`StartShell.tsx:37-47`).
- Journal containers are nested (`App.tsx:68-100` → `ProfileScreen.tsx:84-133` → cards): an early
  return above them would remount every card; per-design differences there must keep the children at
  the same element path.
- Atlas tokens scoped on `html[data-design="atlas"]` also reach `UpdateBanner`, which sits outside
  `<main>` (old review inc-1 F1: variables defined on a frame root did not reach the banner).
- The old journal hub routes broke `graj.spec.ts:119-126` and `dograj.spec.ts:113-120` (old review
  inc-2 F1): no route changes here.
- Old fixed-position offline note covered the "Skończ" button (old review inc-5 F1).

## What we're NOT doing
- No change to the poster look of any existing element; the only poster-visible addition is the
  design selector section in the journal.
- No new routes, no journal hub, no `#tydzien` (the atlas `week` page is the existing `#raport`).
- No atlas page without a counterpart state in the app: stage 2-4 groups, the atlas `offline` page,
  atlas sub-pages that would need new flow steps (they map onto existing states or are not drawn).
- No change to logic, stores, audio, session machines, service worker, copy of existing texts, or
  the spike screen (`?spike=nuty`).
- No pixel-baseline tests; screenshots are compared by eye and never committed.
- No `localStorage` mirror of the preference; no server sync.

## Implementation Approach
**Design switch.** `src/design-choice/` owns the switch: the `Design` type (`'poster' | 'atlas'`,
default `poster`), `parseDesign(unknown)`, a preference store (key `design` in the `profile`
object store), `DesignProvider` + `useDesign()` (context default `poster`, so components rendered
without a provider, e.g. in unit tests, are poster), `DesignFrame` (the one `<main>` per route for
both designs) and `DesignPicker` (the selector, with a poster and an atlas look). The provider wraps
`StartShell` in `src/main.tsx`, reads the preference once and renders nothing until the read settles
(failure, timeout or unknown value → poster), and mirrors the choice to
`document.documentElement.dataset.design` so atlas CSS is scoped from the root.

**Per screen: same container, two views.** Each screen component stays the container: its hooks and
handlers do not move. After the last hook call it returns its atlas view when `useDesign()` is
`atlas`; the poster JSX below stays literally unchanged. Atlas views live next to their container
as `<Screen>.atlas.tsx` (the area increment owns its folder), are stateless (props + callbacks,
ephemeral focus/hover only) and compose the atlas shared set. Where a container renders stateful
child containers (App → ProfileScreen → journal cards), it never early-returns above them: the
per-design difference is expressed by the leaf views and by design-dependent class names on the
same elements, so a switch never remounts a child.

**Two sets, no clash.** Poster stays in `src/design/` (CSS) plus its in-screen JSX. The atlas set
moves from the old `src/ui/` to `src/atlas/`: components keep their names inside that folder,
classes are prefixed `atlas-`, Tailwind tokens are `--color-atlas-*` / `--radius-atlas-*`, mode
variables are `--atlas-*` set by `data-atlas-mode` on the atlas frame, and every element rule
(`html` font size, `body` background and scroll, focus ring, disabled buttons, fonts) is scoped
under `html[data-design="atlas"]`. `src/index.css` gains one `@import` line.

Alternatives rejected (consulted): a full hook/view split of every screen (b) rewrites 760-line
screens to keep poster identical and endangers "main untouched"; a CSS-only atlas skin (c) cannot
draw the atlas structure; a shared primitive kit with two implementations (d) would force poster
screens onto a new API.

## Increments
| # | Name | Phases | Depends on | User-visible | Status | PR |
|---|---|---|---|---|---|---|
| 1 | Design switch foundation and atlas shared set | 1-4 | — | yes | done | — |
| 2 | Atlas: start, weekly report, journal and profile (A2) | 5-8 | 1 | yes | in-progress | — |
| 3 | Atlas: Graj, snapshot, melody check (A3) | 9-11 | 1 | yes | pending | — |
| 4 | Atlas: Dograj się (A4) | 12-13 | 1 | yes | pending | — |
| 5 | Atlas: Razem and update bar (A5) | 14-15 | 1 | yes | pending | — |

Increments 2-5 are stacked on 1 only and run in parallel; they are file-disjoint (table below).
Recommended merge: the whole stack together (1 first), because between 1 and the last area the
atlas option shows screens still in their poster view inside the atlas frame.

### Owned files
| Owner | Files |
|---|---|
| 1 | `src/design-choice/**` (new), `src/atlas/**` (new), `src/main.tsx`, `src/index.css` (one import line), `src/start/StartShell.tsx`, `src/start/StartShell.test.tsx`, `src/App.tsx` (frame + selector section only), `src/App.test.tsx`, `src/profile/profileStore.ts` (doc comment only), `playwright.config.ts`, `playwright.screens.config.ts` (new), `tsconfig.node.json`, `e2e/support/design.ts` (new), `e2e/design-switch.spec.ts` (new), `e2e/screens/capture.ts` (new), `e2e/screens/shell.screens.ts` (new), `context/foundation/design-system.md`, `AGENTS.md` |
| 2 (A2) | `src/start/StartScreen.tsx`, `src/start/*.atlas.tsx`, `src/start/copy.ts`, `src/App.tsx` (atlas chrome of the journal), `src/profile/**` (except `profileStore.ts`), `src/practice/**`, `src/weekly-goal/**`, `src/badges/**`, `src/progress-card/**`, `src/played-minutes/**`, `src/practice-time/**`, `src/month/**`, `src/instruments/**`, `src/reminder/**`, `src/push/**`, `src/weekly-report/**`, `e2e/atlas/start-journal.spec.ts`, `e2e/screens/start-journal.screens.ts` |
| 3 (A3) | `src/graj/**` except `src/graj/Stepper.tsx`, `src/snapshot/**`, `src/melodia/**`, `e2e/atlas/graj-melodia.spec.ts`, `e2e/screens/graj-melodia.screens.ts` |
| 4 (A4) | `src/dograj/**`, `e2e/atlas/dograj.spec.ts`, `e2e/screens/dograj.screens.ts` |
| 5 (A5) | `src/together/**`, `src/pwa/**`, `e2e/atlas/together-app.spec.ts`, `e2e/screens/together-app.screens.ts` |
| nobody | `src/design/**`, `src/graj/Stepper.tsx`, `src/start/WeekStaff.tsx`, `src/spike-nuty/**`, `src/storage/**`, every existing `e2e/*.spec.ts`, `src/start/route.ts` |

**Area rule.** An area increment that needs a missing atlas component, variant, token, frame
feature or a change to any file it does not own stops the phase and ends `Status: blocked` with a
question to the orchestrator (which extends increment 1). It never edits shared files and never adds
a local copy of a shared piece (no local button/card/notice styling in an atlas view).

### Cross-area contracts
- Atlas views keep every role, accessible name, label text and test id of their poster view
  (`design-map.md` §4). Atlas specs enter their own screen by URL hash (`./#graj`, `./#dograj`,
  `./#razem`, `./#melodia`) or create the profile through the journal form, so they do not depend on
  another area's atlas view.
- A2 keeps on the journal landing page, in both designs: the create-profile form (label, radio
  "Gitara", "Gotowe"), `region "Zagrane minuty"` with test id `this-week`, the button "Strona
  główna"; on start: buttons `/^Graj/`, `/Dograj się/`, `/Razem/`, links "Dziennik ćwiczeń",
  "Raport tygodnia" (used by `graj.spec.ts:89-126`, `dograj.spec.ts:74-120`, `dograj-track.spec.ts:79`,
  `razem.spec.ts:59-60`, `melodia.spec.ts:19-27`, `weekly-report.spec.ts:69-109`).
- A3, A4, A5 keep `Tempo-value`, `Tonacja-value`, `Styl-value`, `chord`, "Wróć", "Skończ"; their
  atlas views use the atlas `Stepper` from `src/atlas/` (same `${label}-value` contract), never
  `src/graj/Stepper.tsx`.
- A5's atlas update bar stays in normal flow at the bottom and never covers screen actions.

## Critical Implementation Details
- **Rules of hooks.** The atlas early return comes after the container's last hook call.
- **Stable frame path.** `DesignFrame` renders one `<main>` for both designs with children at the
  same index (`[atlas top bar or nothing, children]`), so switching never remounts the route; it keeps
  `key={route}` from the shell. Poster branch output is byte-identical to today's `<main>`
  (class names, no extra attributes).
- **Gate.** First paint waits for the preference read (one IndexedDB get); the provider settles to
  poster after a 500 ms timeout and still applies a late result.
- **e2e ports.** `E2E_PORT` (default 4173) sets `baseURL`, the preview port (`--port <n> --strictPort`)
  and the `webServer.url`. On this machine bare `pnpm` is broken: build and start the preview with
  `corepack pnpm build && corepack pnpm preview --port <n> --strictPort` first and run Playwright
  with `E2E_PORT=<n>` (the server is reused outside CI). Parallel implementers use ports 4174-4177
  (A2-A5).
- **Phone width.** Design checks run at 390 × 844 (design-system.md *Layout & Spacing*) plus 320 px
  for the narrow check.
- **Screenshots.** `capture.ts` writes to `$SCREENSHOT_DIR` or
  `<main checkout>/.worktrees/_screenshots/wyglad-atlas-do-wyboru/<area>/` (main checkout from
  `git rev-parse --path-format=absolute --git-common-dir`), refuses a tracked path, names files
  `poster-<name>.png`, `atlas-<name>.png` and `ref-<atlasId>.png` (the atlas page from
  `design/grajek-ekrany.html#<id>`, element `#phone`).
- **PR check items** (design-system.md *Sprawdzenie przed oddaniem zmiany UI*): every increment's PR
  description lists what was checked: the changed views against their spec (poster spec for the
  selector, atlas pages for atlas views), 390 px and 320 px, legibility and contrast, visible focus
  and the interaction states touched, `prefers-reduced-motion` where an animation is involved, and a
  screenshot of the changed views. The reviewer puts these into `reviews/pr-summary.md`.

## Shared component catalogue
Living copies: poster → `context/foundation/design-system.md` (*Komponenty w Grajku*, plus the new
*Dwa wyglądy* section); atlas → `src/atlas/README.md` (checked by `src/atlas/README.test.ts`).

### Poster (default, `src/design/`, unchanged)
| Piece | Where | Use |
|---|---|---|
| Frame `.poster-app` + `--<route>` modifier | `poster.css:1-30`, `StartShell.tsx:47`, `App.tsx:56` | page background per route, safe-area padding, scroll |
| `.poster-route`, `.poster-report`, `.journal-layout`, `.start-screen` | `poster.css` | column width and card boxing |
| `.poster-action`, `.poster-button`, `.poster-back` | `poster.css` | main action, secondary button, round back "←" |
| `.poster-panel`, `.poster-summary*` | `poster.css` | panels, summary lists |
| `.poster-screen-header`, `.start-header`, `.journal-header`, `.poster-wordmark`, `.poster-profile-pill` | `poster.css` | headers, brand, profile pill |
| `.start-play`, `.start-tile*`, `.start-stage*` | `poster.css` | start hero and mode tiles |
| `WeekStaff` + `.week-staff*` | `src/start/WeekStaff.tsx` | week as a staff |
| `Stepper` + `.poster-stepper` | `src/graj/Stepper.tsx` | tempo / key / style |
| Screen-specific: `.graj-*`, `.snapshot-notes`, `.dograj-*`, `.room-*`, `.profile-*`, `.melody-result` | `poster.css` | per screen |
| Tokens `--poster-*`, `@theme` `--color-poster-*`, fonts | `poster.css:1-12`, `index.css`, `fonts.css` | colours by role, Bricolage / Instrument Sans |
| `DesignPicker` (poster look) | `src/design-choice/` (new, inc 1) | design selector in the journal |

### Atlas (alternative, `src/atlas/`, ported from `feat/nowy-wyglad-ekranow/1:src/ui/`)
| Component | Contract (summary; full table in `src/atlas/README.md`) | Atlas pages |
|---|---|---|
| `AtlasTopBar` (was the bar of `AppFrame`) | "/// Grajek" brand + route group kicker; rendered by `DesignFrame` | every page |
| `atlasMode(route)`, `atlasKicker(route)` (was `routeMode`/`routeKicker`) | `play` (start, graj, melodia), `along` (dograj), `together` (razem), `journal` (dziennik, profil, raport) | theme per group |
| `ScreenHeader`, `Lead` | title + CSS-generated kicker; lead paragraph | every page |
| `Art`, `Panel` | big art card (value, caption, rings); panel tones accent/light/plain | most pages |
| `Button`, `LinkButton`, `ActionList` | primary/outline, 47 px, full width; native props without `className` | every page |
| `HeroLink`, `Tile`, `TileGrid` | start hero and mode tiles | home |
| `Row`, `RowList` | `<dl>` label/value rows, `valueTestId` | week, snap, mresult, record, room, instruments, month |
| `Notice` | info/warn, status/alert, live region | all `~n` variants |
| `Field`, `TextInput`, `Select`, `TextArea` | labelled controls with hint/error ids | profile, log, goal, practiceTime, join |
| `Stepper` | same contract as `src/graj/Stepper.tsx` (`${label}-value`, −/+ names) | play/mix, dsetup, host |
| `ChoiceGroup`, `ChoiceGrid`, `ToggleGroup`, `Disclosure` | radiogroup with arrow keys (`radioKeys.ts`), pick grid, pressed toggles, expandable section | pick, melody, log, goal, practiceTime, notify, profile |
| `BeatBar`, `Notes`, `Waveform`, `WeekStrip`, `Calendar` | beat, chord tones, decorative wave, week strip, month calendar | play, answer, listen, record, week, journal, month |
| `DesignPicker` (atlas look) | `src/design-choice/` | profile |

## Phase 1: Design preference, provider and gate
### Overview
The design choice exists as data: type, parsing with fallback, persistence, a provider and a hook.
### Required changes
#### 1. Design type and parsing
- **File**: `src/design-choice/design.ts`
- **Goal**: one definition of the designs and the fallback rule.
- **Contract**: `type Design = 'poster' | 'atlas'`; `DEFAULT_DESIGN = 'poster'`; `DESIGNS` (ordered, poster first); `parseDesign(value: unknown): Design` returns the value only when it is a known design, else `poster`.
#### 2. Preference store
- **File**: `src/design-choice/designStore.ts`, `src/design-choice/designStore.test.ts`
- **Goal**: persist the choice through the storage contract with no migration.
- **Contract**: `DesignStore { load(): Promise<Design>; save(design: Design): Promise<void> }`; `createIndexedDbDesignStore(open?: OpenConnection)` using `createConnection` from `src/storage`, object store `profile`, fixed key `design`, value the design string. `load` resolves `poster` for a missing, unknown or unreadable value (never rejects). Tests with `fake-indexeddb` as the other store tests do: missing → poster, `'atlas'` round-trip, `'neon'`/`42`/`null` → poster, profile record under `current` untouched by save.
#### 3. Provider and hook
- **File**: `src/design-choice/DesignProvider.tsx`, `src/design-choice/DesignProvider.test.tsx`, `src/design-choice/index.ts`
- **Goal**: expose the design to every view and switch it at runtime.
- **Contract**: `DesignProvider({ store?, initialDesign?, children })`; `useDesign(): Design` (context default `poster`); `useSetDesign(): (d: Design) => void` (updates state at once, then saves; a failed save keeps the choice for the session). With `initialDesign` it renders immediately and never reads; otherwise it renders `null` until `load` settles or 500 ms pass (then poster; a later result still applies). Keeps `document.documentElement.dataset.design` equal to the current design.
#### 4. Wiring and storage doc
- **File**: `src/main.tsx`, `src/profile/profileStore.ts` (doc comment only)
- **Goal**: wrap `StartShell` (not the spike route) in `DesignProvider`; document that key `design` of the `profile` store belongs to `src/design-choice/`.
- **Contract**: no change to `StartShell` props; spike route unaffected.
### Success criteria
#### Automated
- `corepack pnpm test -- src/design-choice` passes (parse, store, provider: default poster, unknown value poster, switching updates consumers and `html[data-design]`, failed save keeps the choice, gate renders nothing until load settles)
- `corepack pnpm typecheck` and `corepack pnpm lint` pass
#### Manual
- On a fresh device profile the app opens in poster with no visible delay

## Phase 2: Atlas shared set, scoped
### Overview
Port the approved `src/ui` layer to `src/atlas/`, renamed and scoped so nothing reaches poster.
### Required changes
#### 1. Atlas tokens and global rules
- **File**: `src/atlas/atlas.css`, `src/index.css` (one `@import './atlas/atlas.css';` after the poster imports)
- **Goal**: the atlas palette, radii, mode variables and element rules, all prefixed or scoped.
- **Contract**: `@theme` names only `--color-atlas-*`, `--radius-atlas-*`, `--font-atlas-*`; mode variables `--atlas-accent`, `--atlas-frame-bg`, `--atlas-frame-fg`, `--atlas-btn-bg`, `--atlas-btn-fg`, `--atlas-outline` defined on `html[data-design="atlas"]` (default play values) and per `[data-atlas-mode]`; `html` font size, `body` background/colour/font, focus ring and disabled-button rules only under `html[data-design="atlas"]`; component classes `atlas-*`. No rule matches when `data-design` is `poster` or absent.
#### 2. Atlas components
- **File**: `src/atlas/*.tsx`, `src/atlas/index.ts`, `src/atlas/types.ts`, `src/atlas/radioKeys.ts`, `src/atlas/kicker.ts`, `src/atlas/mode.ts`, `src/atlas/Stepper.tsx`, `src/atlas/AtlasTopBar.tsx`
- **Goal**: every component of the old catalogue (`feat/nowy-wyglad-ekranow/1:src/ui/README.md`) with its approved contract, reading only atlas tokens. `AppFrame` becomes `AtlasTopBar` (bar only; the `<main>` belongs to `DesignFrame`). `Stepper` is a new file with the same contract as `src/graj/Stepper.tsx` (the poster one is not moved or edited). `mode.ts` exports `AtlasMode`, `atlasMode(route: Route)`, `atlasKicker(route: Route)` (importing the `Route` type from `src/start/route.ts`, which is not edited).
- **Contract**: components accept no `className`/`style`; containers pass through `aria-*`, `role`, `id`, `data-testid`; `WeekStrip`/`Calendar` take per-day accessible names; `ChoiceGrid` radio mode is keyboard-operable (old review fixes kept).
#### 3. Tests and catalogue
- **File**: `src/atlas/primitives.test.tsx`, `src/atlas/composites.test.tsx`, `src/atlas/README.md`, `src/atlas/README.test.ts`
- **Goal**: port the old tests; the README lists every export with its contract and atlas pages, and states the area rule; the README test fails when an export has no row.
### Success criteria
#### Automated
- `corepack pnpm test -- src/atlas` passes
- `grep -rnE "^\s*(html|body|:focus-visible|button|\[data-mode)" src/atlas/atlas.css` finds no unscoped element rule (every element rule starts with `html[data-design="atlas"]`)
- Full `corepack pnpm test`, `typecheck`, `lint` pass (poster tests untouched)
#### Manual
- Each atlas component matches its atlas pages in a throwaway story (or the screenshot of Phase 4)

## Phase 3: Frame and selector
### Overview
Both frames go through `DesignFrame`; the journal gets the selector.
### Required changes
#### 1. DesignFrame
- **File**: `src/design-choice/DesignFrame.tsx`, `src/design-choice/DesignFrame.test.tsx`
- **Goal**: one `<main>` per route for both designs.
- **Contract**: `DesignFrame({ posterClassName, route, children })`. Poster: `<main className={posterClassName}>{children}</main>`, identical to today. Atlas: `<main className="atlas-frame" data-atlas-mode={atlasMode(route)}>` with `AtlasTopBar` before the children and the kicker context set to `atlasKicker(route)`. Children keep their index in both designs.
#### 2. Shell and journal frames
- **File**: `src/start/StartShell.tsx`, `src/App.tsx`
- **Goal**: replace the two literal `<main>` elements by `DesignFrame` (shell keeps `key={route}`), and make the shell's `poster-route` wrapper class design-dependent (`atlas-route` in atlas) on the same `<div>`. Poster DOM unchanged.
#### 3. Selector
- **File**: `src/design-choice/DesignPicker.tsx`, `src/design-choice/DesignPicker.test.tsx`, `src/design-choice/copy.ts`, `src/App.tsx` (section after `InstrumentsCard`, profile state only)
- **Goal**: the user picks the look in the journal.
- **Contract**: a `<section>` region named by its `h2` "Wygląd aplikacji" with a radiogroup (same name) of two radios "Plakat" (hint "domyślny") and "Atlas"; arrow keys move the choice; selecting calls `useSetDesign`. Poster look follows design-system.md (radio pattern of the journal: `rounded-2xl border-2`, checked `bg-poster-yellow`, 3 px focus outline); atlas look uses `ChoiceGroup` from `src/atlas/`.
#### 4. Tests
- **File**: `src/App.test.tsx`, `src/start/StartShell.test.tsx`
- **Goal**: existing assertions untouched and green (poster DOM proof); new tests: the selector shows "Plakat" checked by default; choosing Atlas sets `html[data-design="atlas"]` and the atlas frame on the same `<main>` element (same node before and after); the log panel opened with "Zagrałem!" stays open after switching and back; the profile store `load` is called once across switches (no remount).
### Success criteria
#### Automated
- `corepack pnpm test` passes, with no edit to existing assertions in `App.test.tsx` and `StartShell.test.tsx`
- `corepack pnpm typecheck`, `lint`, `build` pass
#### Manual
- Poster journal: the selector section matches design-system.md (colours by role, type, spacing, focus) at 390 px and 320 px

## Phase 4: e2e, screenshots and docs
### Overview
Prove the switch end to end at phone width, let implementers run e2e in parallel, and document both designs.
### Required changes
#### 1. Configurable port
- **File**: `playwright.config.ts`
- **Contract**: `PORT = Number(process.env.E2E_PORT ?? 4173)`; `webServer.command` `pnpm build && pnpm preview --port ${PORT} --strictPort`; `baseURL`/`url` from `PORT`. Default behaviour (CI) unchanged.
#### 2. Design helper and switch spec
- **File**: `e2e/support/design.ts`, `e2e/design-switch.spec.ts`
- **Goal**: `setDesign(page, design)` writes key `design` into the `grajek` database's `profile` store from the page and reloads; the spec (viewport 390 × 844) checks: default `html[data-design="poster"]` and poster computed styles as before (body background `rgb(30, 58, 138)`, root font size 16 px on start, `.poster-app` paper background); stored `'neon'` → poster; on the journal, choosing "Atlas" switches without navigation (a `window` marker set before survives) and the "Zagrałem!" panel stays open; reload keeps atlas; atlas frame `data-atlas-mode` and `--atlas-accent` per route (`./` play, `#dograj` along, `#razem` together, `#dziennik` journal); choosing "Plakat" returns to poster.
#### 3. Screenshot harness
- **File**: `playwright.screens.config.ts`, `e2e/screens/capture.ts`, `e2e/screens/shell.screens.ts`, `tsconfig.node.json`
- **Goal**: port the old harness (re-pointed to this change folder and atlas copy); `shot(page, area, name, design)` and `atlasShot(page, area, atlasId)` per *Critical Implementation Details*; `shell.screens.ts` shoots start and journal in both designs plus `ref-home`, `ref-profile`. Not part of the default e2e run.
#### 4. Docs
- **File**: `context/foundation/design-system.md`, `AGENTS.md`
- **Goal**: a short Polish section *Dwa wyglądy* (poster is the default standard; atlas is the alternative, its catalogue and rules in `src/atlas/README.md`; how views switch; poster rules still apply to every poster change) and one line in AGENTS.md pointing atlas work to `src/atlas/README.md`.
### Success criteria
#### Automated
- `E2E_PORT=4174 corepack pnpm exec playwright test e2e/design-switch.spec.ts` passes against a preview started on 4174
- The full e2e suite passes on the default port (poster default, no spec edited)
- `corepack pnpm exec playwright test -c playwright.screens.config.ts e2e/screens/shell.screens.ts` writes the PNGs to the screenshot folder and `git status --porcelain` shows none of them
#### Manual
- Shell screenshots (poster and atlas start/journal, 390 px) compared with the atlas references; poster ones identical to main apart from the selector section

## Phase 5: A2 — start and weekly report
### Overview
Atlas views for start (`home`) and the weekly report (`week`).
### Required changes
#### 1. Start
- **File**: `src/start/StartScreen.tsx`, `src/start/StartScreen.atlas.tsx`, `src/start/copy.ts`
- **Goal**: early return to the atlas view after the hooks; atlas title "Jak dziś gramy?" (new copy constant), `HeroLink` for Graj, `Tile`s for Dograj się and Razem, week `WeekStrip`, links "Dziennik ćwiczeń" and "Raport tygodnia".
- **Contract**: buttons `/^Graj/`, `/Dograj się/`, `/Razem/` stay buttons; links keep names and hrefs.
#### 2. Weekly report
- **File**: `src/weekly-report/WeeklyReportCard.tsx`, `src/weekly-report/WeeklyReportCard.atlas.tsx`
- **Contract**: `region "Raport tygodnia"`, back link "Strona główna" `href="#"`, empty text unchanged.
#### 3. Tests
- **File**: `src/start/StartScreen.atlas.test.tsx`, `src/weekly-report/WeeklyReportCard.atlas.test.tsx`
- **Goal**: render with `DesignProvider initialDesign="atlas"`; same roles/names as poster.
### Success criteria
#### Automated
- `corepack pnpm test -- src/start src/weekly-report` passes; existing poster tests unchanged
#### Manual
- Atlas start and report match `#home`, `#week`

## Phase 6: A2 — journal chrome, profile creation, log and week
### Overview
Atlas look of the journal page shell and its first cards, without changing the composition.
### Required changes
#### 1. Journal frame content
- **File**: `src/App.tsx`, `src/profile/ProfileScreen.tsx`, `src/profile/CreateProfileScreen.tsx`, `src/profile/*.atlas.tsx`
- **Goal**: atlas header, profile pill, "Zagrałem!" button, saved status, retry state and create-profile form in atlas look. `App` and `ProfileScreen` keep rendering the same child containers at the same element paths in both designs (design-dependent leaf views/class names only); `CreateProfileScreen` has no stateful children and may early-return its atlas view, with its form state kept in the container.
- **Contract**: heading "Dziennik", button "Strona główna", label "Jak masz na imię? Może być pseudonim.", radios, "Gotowe", heading "Na czym grasz?".
#### 2. Log and week
- **File**: `src/practice/LogPractice.tsx`, `src/practice/WeekView.tsx`, `src/practice/*.atlas.tsx`
- **Goal**: atlas `log`/`logged`/`journal` week strip; `LogPractice` keeps its form state in the container.
- **Contract**: radios "20 min"/"60 min", "Zapisz", "Super! Zapisane.", `list "Ten tydzień"` item names, "Poniedziałek: dopisz granie".
### Success criteria
#### Automated
- `corepack pnpm test -- src/App src/profile src/practice` passes; a new test switches design with the log panel open and a minutes choice made, and both survive
#### Manual
- Atlas journal top and log match `#profile`, `#journal`, `#log`, `#logged`

## Phase 7: A2 — remaining journal cards
### Overview
Atlas leaf views for goal, badges, progress card, played minutes, practice time, month, instruments, reminders and notifications.
### Required changes
#### 1. Cards
- **File**: `src/weekly-goal/WeeklyGoalCard.tsx`, `src/badges/BadgesCard.tsx`, `src/progress-card/ShareCardButton.tsx`, `src/played-minutes/PlayedMinutesCard.tsx`, `src/practice-time/PracticeTimeCard.tsx`, `src/month/MonthCard.tsx`, `src/instruments/InstrumentsCard.tsx`, `src/instruments/AddInstrumentForm.tsx`, `src/reminder/ReminderDays.tsx`, `src/push/NotificationsPanel.tsx`, and a `*.atlas.tsx` per card
- **Goal**: each card container early-returns its atlas view after its hooks (leaf containers only; `InstrumentsCard` keeps `AddInstrumentForm` at the same path or lifts its state); same regions, names, test ids; atlas pages `goal`, `badges`, `progress`, `micMinutes`, `practiceTime`, `month`, `instruments`, `notify`.
### Success criteria
#### Automated
- `corepack pnpm test` passes; existing card tests (including `WeekView.test.tsx` and `MonthCard.test.tsx` class assertions, which stay poster) unchanged
#### Manual
- Atlas cards match their atlas pages at 390 px

## Phase 8: A2 — atlas e2e and screenshots
### Required changes
#### 1. Specs and shots
- **File**: `e2e/atlas/start-journal.spec.ts`, `e2e/screens/start-journal.screens.ts`
- **Goal**: under `setDesign(page, 'atlas')`: start → journal create profile → log a practice → weekly goal → report link → back; shots of both designs for home, week, profile creation, journal, log, logged, each card, plus `ref-*` of their atlas pages, area `start-journal`.
### Success criteria
#### Automated
- `E2E_PORT=4174 corepack pnpm exec playwright test e2e/atlas/start-journal.spec.ts` passes, and the existing journal, start and report specs pass on 4174
- `corepack pnpm exec playwright test -c playwright.screens.config.ts e2e/screens/start-journal.screens.ts` writes the shots outside git
#### Manual
- Screenshots compared side by side with the atlas references; PR check items (design-system.md) recorded

## Phase 9: A3 — Graj and snapshot
### Required changes
#### 1. Graj
- **File**: `src/graj/GrajScreen.tsx`, `src/graj/GrajScreen.atlas.tsx`, `src/graj/copy.ts`
- **Goal**: atlas view per existing branch (picker → `pick`, playing → `play`/`mix`/`listen`/`answer` per current `view`, ended → `snap`), using atlas `Art`, `BeatBar`, `Notes`, `ChoiceGroup`, `Stepper`; no flow change.
- **Contract**: test ids `chord`, `hint-tones`, `hint-extras`, `hint-key`, `answer-turn`, `Tempo-value`, `Tonacja-value`; names "Gitara", "Skocznie", "Szybciej", "Tonacja wyżej", "Skończ", "Wróć", "Sprawdź melodię"; texts "Słyszę, że grasz", "Zapisane. Zagrane: …".
#### 2. Snapshot
- **File**: `src/snapshot/SnapshotCard.tsx`, `src/snapshot/SnapshotCard.atlas.tsx`
- **Goal**: `RowList` of `snapshotRows()`; `keepScreenOn` effect stays in the container.
### Success criteria
#### Automated
- `corepack pnpm test -- src/graj src/snapshot` passes, with new atlas render tests

## Phase 10: A3 — melody check
### Required changes
#### 1. Melody
- **File**: `src/melodia/MelodyCheckScreen.tsx`, `src/melodia/MelodyCheckScreen.atlas.tsx`
- **Goal**: atlas `melody`/`mcount`/`mplay`/`mresult` per existing state; `Staff` from `src/spike-nuty/Staff.tsx` inside an atlas `Panel` (spike file untouched, VexFlow stays lazy); the lazy chunk boundary unchanged.
- **Contract**: "Flet", `region "Nuty"`, radio "Panie Janie", "Start", "Stop", "Zagraj jeszcze raz", "Wróć"; URL `#melodia` ↔ `#graj`.
### Success criteria
#### Automated
- `corepack pnpm test -- src/melodia` passes

## Phase 11: A3 — atlas e2e and screenshots
### Required changes
- **File**: `e2e/atlas/graj-melodia.spec.ts`, `e2e/screens/graj-melodia.screens.ts`
- **Goal**: under atlas, `./#graj` pick → play → tempo/key → finish → snapshot; `./#melodia` pick → start → stop; shots of both designs and `ref-pick`, `ref-play`, `ref-mix`, `ref-listen`, `ref-answer`, `ref-snap`, `ref-melody`, `ref-mcount`, `ref-mplay`, `ref-mresult`, area `graj-melodia`.
### Success criteria
#### Automated
- `E2E_PORT=4175 corepack pnpm exec playwright test e2e/atlas/graj-melodia.spec.ts e2e/graj.spec.ts e2e/melodia.spec.ts` passes
- The screens run writes its shots outside git
#### Manual
- Screenshots compared with the atlas; PR check items recorded

## Phase 12: A4 — Dograj się
### Required changes
- **File**: `src/dograj/DograjScreen.tsx`, `src/dograj/DograjScreen.atlas.tsx` (may be split into `src/dograj/atlas/*.tsx` sub-views), `src/dograj/copy.ts`
- **Goal**: atlas view per existing render branch and setup step (`base`, `import`, `dpick`, `dsetup`, `count`, `record`, `takes`, `take`, `playback`, `export`, `delete`, `deltrack`); all ~20 state values stay in the container; recording controls keep their disabled/enabled behaviour (no change of "Szybciej" semantics).
- **Contract**: heading "Dograj się" / "Dograj się: <title>", radio "Do nagrania", test ids `track-file`, `timer`, names "Nagrywaj", "Skończ", "Odsłuchaj całość", "Zatrzymaj", "Usuń", "Tak, usuń", "Udostępnij", list items of takes.
### Success criteria
#### Automated
- `corepack pnpm test -- src/dograj` passes (existing `DograjScreen.test.tsx`, `DograjTrackScreen.test.tsx` unchanged) with new atlas render tests

## Phase 13: A4 — atlas e2e and screenshots
### Required changes
- **File**: `e2e/atlas/dograj.spec.ts`, `e2e/screens/dograj.screens.ts`
- **Goal**: under atlas, `./#dograj` base → record → take → playback → delete, and the track import path; shots of both designs with `ref-*` of the Dograj pages, area `dograj`.
### Success criteria
#### Automated
- `E2E_PORT=4176 corepack pnpm exec playwright test e2e/atlas/dograj.spec.ts e2e/dograj.spec.ts e2e/dograj-track.spec.ts` passes
- The screens run writes its shots outside git
#### Manual
- Screenshots compared with the atlas; PR check items recorded

## Phase 14: A5 — Razem and update bar
### Required changes
#### 1. Razem
- **File**: `src/together/TogetherScreen.tsx`, `src/together/TogetherScreen.atlas.tsx`, `src/together/copy.ts`
- **Goal**: atlas `together`/`host`/`room`/`join`/`joined`/`sync`/`ensemble`/`ended` per existing state; atlas `Stepper`, `Row`s for read-only settings.
- **Contract**: heading "Razem", test ids `room-code`, `Styl-value`, `Tempo-value`, `waiting`, `chord`, `next-chord`, `bar`; names "Graj razem", "Dołącz ponownie", "Wróć"; deep link `#razem/<code>`.
#### 2. Update bar
- **File**: `src/pwa/UpdateBanner.tsx`, `src/pwa/UpdateBanner.atlas.tsx`
- **Goal**: atlas `update` look in normal flow at the bottom, never covering actions; texts "Jest nowa wersja"/"Odśwież" unchanged.
### Success criteria
#### Automated
- `corepack pnpm test -- src/together src/pwa` passes with new atlas render tests

## Phase 15: A5 — atlas e2e and screenshots
### Required changes
- **File**: `e2e/atlas/together-app.spec.ts`, `e2e/screens/together-app.screens.ts`
- **Goal**: under atlas, host a room, join by deep link, play, end; update bar visible without covering "Skończ"; shots of both designs and `ref-*` of the Razem pages and `ref-update`, area `together-app`.
### Success criteria
#### Automated
- `E2E_PORT=4177 corepack pnpm exec playwright test e2e/atlas/together-app.spec.ts e2e/razem.spec.ts e2e/update.spec.ts` passes
- The screens run writes its shots outside git
#### Manual
- Screenshots compared with the atlas; PR check items recorded

## Testing Strategy
- Unit (Vitest + Testing Library): the switch (parse, store, provider, frame, picker); every atlas
  view rendered under `DesignProvider initialDesign="atlas"` asserting the same roles/names/test ids
  as its poster view; existing poster tests stay unchanged as the proof that poster is untouched.
- e2e (Playwright, Pixel 7 project, 390 × 844 for design checks): `design-switch.spec.ts` for the
  switch, persistence, fallback and no-leak checks; one atlas flow spec per area; the whole existing
  suite stays on poster (default) and green. Full suite once per review.
- Screenshots (separate config, not in CI): both designs plus atlas references per area, compared by eye.

## Performance Notes
One IndexedDB read before first paint (bounded by a 500 ms fallback). Atlas views are imported by
their containers, so they join the same chunks (melodia stays lazy); atlas CSS adds to the one
stylesheet.

## References
- `design-map.md` (this folder): the main-design mapping
- `design/grajek-ekrany.html`: atlas spec (identical to `feat/nowy-wyglad-ekranow/1:context/changes/nowy-wyglad-ekranow/design/grajek-ekrany.html`)
- `context/foundation/design-system.md`, `AGENTS.md`
- Old atlas work: `feat/nowy-wyglad-ekranow/1` (`src/ui/**`, `e2e/screens/capture.ts`, `playwright.screens.config.ts`, `e2e/design-smoke.spec.ts`), `/3` (`melodia/{CountIn,MelodyPicker,MelodyResult,StaffPanel}`, `snapshot/SnapshotRows`, graj views), `/4` (`dograj/{BaseChoice,CountIn,InstrumentPick,RecordSetup,Recording,ShareControl,TakeView,TakesList,TrackImport}`), `/5` (`together/{Ensemble,JoinForm,RoomCode,RoomSettings,RoomSettingsList,SessionEnded,SyncCountdown,TogetherIntro}`, `pwa/AppStatusBar`); reviews in `context/changes/nowy-wyglad-ekranow/reviews/` on those branches. Port their markup into `*.atlas.tsx` views; do not cherry-pick (different base).

## Progress

### Phase 1: Design preference, provider and gate
#### Automated
- [x] 1.1 `corepack pnpm test -- src/design-choice` passes (parse, store, provider: default poster, unknown value poster, switching updates consumers and `html[data-design]`, failed save keeps the choice, gate renders nothing until load settles) — 4830d90
- [x] 1.2 `corepack pnpm typecheck` and `corepack pnpm lint` pass — 4830d90
#### Manual
- [ ] 1.3 On a fresh device profile the app opens in poster with no visible delay

### Phase 2: Atlas shared set, scoped
#### Automated
- [x] 2.1 `corepack pnpm test -- src/atlas` passes — 4092d73
- [x] 2.2 `grep -rnE "^\s*(html|body|:focus-visible|button|\[data-mode)" src/atlas/atlas.css` finds no unscoped element rule (every element rule starts with `html[data-design="atlas"]`) — 4092d73
- [x] 2.3 Full `corepack pnpm test`, `typecheck`, `lint` pass (poster tests untouched) — 4092d73
#### Manual
- [ ] 2.4 Each atlas component matches its atlas pages in a throwaway story (or the screenshot of Phase 4)

### Phase 3: Frame and selector
#### Automated
- [x] 3.1 `corepack pnpm test` passes, with no edit to existing assertions in `App.test.tsx` and `StartShell.test.tsx` — 859a708
- [x] 3.2 `corepack pnpm typecheck`, `lint`, `build` pass — 859a708
#### Manual
- [ ] 3.3 Poster journal: the selector section matches design-system.md (colours by role, type, spacing, focus) at 390 px and 320 px

### Phase 4: e2e, screenshots and docs
#### Automated
- [x] 4.1 `E2E_PORT=4174 corepack pnpm exec playwright test e2e/design-switch.spec.ts` passes against a preview started on 4174 — 3a45cef
- [x] 4.2 The full e2e suite passes on the default port (poster default, no spec edited) — 3a45cef
- [x] 4.3 `corepack pnpm exec playwright test -c playwright.screens.config.ts e2e/screens/shell.screens.ts` writes the PNGs to the screenshot folder and `git status --porcelain` shows none of them — 3a45cef
#### Manual
- [ ] 4.4 Shell screenshots (poster and atlas start/journal, 390 px) compared with the atlas references; poster ones identical to main apart from the selector section

### Phase 5: A2 — start and weekly report
#### Automated
- [x] 5.1 `corepack pnpm test -- src/start src/weekly-report` passes; existing poster tests unchanged — 75098db
#### Manual
- [ ] 5.2 Atlas start and report match `#home`, `#week`

### Phase 6: A2 — journal chrome, profile creation, log and week
#### Automated
- [x] 6.1 `corepack pnpm test -- src/App src/profile src/practice` passes; a new test switches design with the log panel open and a minutes choice made, and both survive — 5db9188
#### Manual
- [ ] 6.2 Atlas journal top and log match `#profile`, `#journal`, `#log`, `#logged`

### Phase 7: A2 — remaining journal cards
#### Automated
- [x] 7.1 `corepack pnpm test` passes; existing card tests (including `WeekView.test.tsx` and `MonthCard.test.tsx` class assertions, which stay poster) unchanged — b7999bf
#### Manual
- [ ] 7.2 Atlas cards match their atlas pages at 390 px

### Phase 8: A2 — atlas e2e and screenshots
#### Automated
- [x] 8.1 `E2E_PORT=4174 corepack pnpm exec playwright test e2e/atlas/start-journal.spec.ts` passes, and the existing journal, start and report specs pass on 4174 — 0e298a8
- [x] 8.2 `corepack pnpm exec playwright test -c playwright.screens.config.ts e2e/screens/start-journal.screens.ts` writes the shots outside git — 0e298a8
#### Manual
- [ ] 8.3 Screenshots compared side by side with the atlas references; PR check items (design-system.md) recorded

### Phase 9: A3 — Graj and snapshot
#### Automated
- [ ] 9.1 `corepack pnpm test -- src/graj src/snapshot` passes, with new atlas render tests

### Phase 10: A3 — melody check
#### Automated
- [ ] 10.1 `corepack pnpm test -- src/melodia` passes

### Phase 11: A3 — atlas e2e and screenshots
#### Automated
- [ ] 11.1 `E2E_PORT=4175 corepack pnpm exec playwright test e2e/atlas/graj-melodia.spec.ts e2e/graj.spec.ts e2e/melodia.spec.ts` passes
- [ ] 11.2 The screens run writes its shots outside git
#### Manual
- [ ] 11.3 Screenshots compared with the atlas; PR check items recorded

### Phase 12: A4 — Dograj się
#### Automated
- [ ] 12.1 `corepack pnpm test -- src/dograj` passes (existing `DograjScreen.test.tsx`, `DograjTrackScreen.test.tsx` unchanged) with new atlas render tests

### Phase 13: A4 — atlas e2e and screenshots
#### Automated
- [ ] 13.1 `E2E_PORT=4176 corepack pnpm exec playwright test e2e/atlas/dograj.spec.ts e2e/dograj.spec.ts e2e/dograj-track.spec.ts` passes
- [ ] 13.2 The screens run writes its shots outside git
#### Manual
- [ ] 13.3 Screenshots compared with the atlas; PR check items recorded

### Phase 14: A5 — Razem and update bar
#### Automated
- [ ] 14.1 `corepack pnpm test -- src/together src/pwa` passes with new atlas render tests

### Phase 15: A5 — atlas e2e and screenshots
#### Automated
- [ ] 15.1 `E2E_PORT=4177 corepack pnpm exec playwright test e2e/atlas/together-app.spec.ts e2e/razem.spec.ts e2e/update.spec.ts` passes
- [ ] 15.2 The screens run writes its shots outside git
#### Manual
- [ ] 15.3 Screenshots compared with the atlas; PR check items recorded
