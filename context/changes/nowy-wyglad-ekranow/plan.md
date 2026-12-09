# New visual design of the app screens (stage 1) — Implementation Plan

## Overview
Move every stage-1 screen of Grajek onto the new design from the screen atlas
(`design/grajek-ekrany.html`): a pine/milk "phone card" look with a top bar, one
accent colour per mode (Graj lime, Dograj się clay, Razem sky, Dziennik light),
art cards, 47 px buttons, rows, notices, week strip and calendar. Increment 1
builds one shared UI layer (`src/ui/`) and the app shell; four parallel area
increments then rebuild their screens from it, keeping logic, storage, copy
and the behaviour the tests pin.

## Current State Analysis
- There is no shared UI module. Every component writes Tailwind strings
  inline. The primary button `min-h-14 rounded-2xl bg-amber-300 … text-blue-950`
  is copied in about 9 journal files (e.g. `src/profile/CreateProfileScreen.tsx:126`,
  `src/practice/LogPractice.tsx:235`, `src/month/MonthCard.tsx:38`). `bigButton`/`primaryButton`
  are copied in `src/graj/GrajScreen.tsx:64-67`, `src/melodia/MelodyCheckScreen.tsx:56-59`,
  `src/dograj/DograjScreen.tsx:84-87` and `src/together/TogetherScreen.tsx:61-64`.
  The card wrapper `rounded-2xl bg-white/10 p-4` appears 3 times (`src/played-minutes/PlayedMinutesCard.tsx:184`,
  `src/practice-time/PracticeTimeCard.tsx:99`, `src/weekly-goal/WeeklyGoalCard.tsx:158`).
- The only shared component is `src/graj/Stepper.tsx` (imported by `src/graj/GrajScreen.tsx:53`
  and `src/dograj/DograjScreen.tsx:7`). `src/together/TogetherScreen.tsx:68-103` holds a copy of it.
- Tokens: `src/index.css:3-7` has only `--font-sans` and `--color-brand: #1e3a8a`; the body is
  brand blue with white text (`src/index.css:19-26`). `index.html:7` and `vite.config.ts:8`
  pin the theme colour `#1e3a8a`.
- The app shell is `src/start/StartShell.tsx`, not `src/App.tsx`. It routes by hash
  (`src/start/route.ts:7-25`: start, graj, dograj, razem, `razem/<code>`, dziennik, melodia) and
  wraps each screen in its own `<main>` with safe-area padding (`StartShell.tsx:38-46`).
  `#dziennik` returns `<App onHome>` directly (`StartShell.tsx:33-35`).
- `src/App.tsx` is the journal container: its own `<main>` (`App.tsx:53`), a "Strona główna"
  button when `onHome` is given (`App.tsx:63-72`), CreateProfileScreen or ProfileScreen plus
  PracticeTimeCard, PlayedMinutesCard, MonthCard, InstrumentsCard and NotificationsPanel on one
  page, and a second `<UpdateBanner />` (`App.tsx:125`; the shell renders one at `StartShell.tsx:69`).
- `src/start/StartScreen.tsx:16-42`: h1 "Grajek", three amber entry buttons from
  `src/start/entries.ts:13-15`, the "Dziennik ćwiczeń" link and the WeeklyReportCard inline.
- `SnapshotCard` is rendered only by Graj (`src/graj/GrajScreen.tsx:321`); `ReminderDays` only by
  `src/push/NotificationsPanel.tsx:12`; `Staff.tsx` (VexFlow) lives in `src/spike-nuty/` and is
  used by `src/melodia/MelodyCheckScreen.tsx:21` and the spike screen.
- No offline UI exists: `navigator.onLine` is read only in `src/pwa/updates.ts:49`.
- Tests pin roles, accessible names, heading levels, labels, test ids (`chord`, `answer-turn`,
  `hint-*`, `${label}-value`, `timer`, `track-file`, `room-code`, `waiting`, `this-week`) and
  Polish texts as literals. Class names are asserted in three tests only:
  `src/practice/WeekView.test.tsx:17-59`, `src/month/MonthCard.test.tsx:57`,
  `src/snapshot/SnapshotCard.test.tsx:59-62`.
- e2e navigation contracts across areas: start entry buttons named `/^Graj/`, `/Dograj się/`,
  `/Razem/` (`e2e/graj.spec.ts:90`, `e2e/dograj.spec.ts:74`, `e2e/razem.spec.ts:59`), the
  "Dziennik ćwiczeń" link (`e2e/dograj.spec.ts:114`, `e2e/weekly-report.spec.ts:90`), the
  "Strona główna" button on `#dziennik` (`e2e/graj.spec.ts:129`), h1 "Grajek" on the profile
  welcome (`e2e/update.spec.ts:21`, `e2e/offline.spec.ts:5`).
- Playwright runs one project, `mobile-chromium` (Pixel 7), against `pnpm build && pnpm preview`
  on port 4173 (`playwright.config.ts:17-35`).

## Desired End State
- Every stage-1 screen and state in the atlas groups Start i postęp, Graj, Sprawdź melodię,
  Dograj się, Razem, Dziennik and Aplikacja looks like its atlas page at phone width: pine
  (or milk) card, top bar "/// Grajek" with a home control, mode kicker and accent, art cards,
  rows, notices, 47 px buttons, 8 px gaps, 22-25 px margins.
- All of it is composed from `src/ui/` components. No screen file defines its own button,
  card, notice, field, chip or stepper styling.
- The journal is a hub (`#dziennik`: greeting, goal art, week strip, "Zagrałem!" in place, links)
  with one sub-view per section (`#dziennik/<section>`); the weekly report has its own route
  `#tydzien` linked from the start screen.
- An offline note and the update prompt appear in one bottom app-status bar.
- `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm build` and the e2e suite pass.

### Key discoveries
- The shell, not `App.tsx`, is the cross-cutting file (`src/start/StartShell.tsx:16-72`); `App.tsx`
  is the journal and belongs to the journal area.
- `src/start/route.ts:10` already maps a sub-path (`razem/<code>`) to a route, so
  `dziennik/<section>` fits the same shape without breaking `goto('./#dziennik')`.
- `src/start/StartShell.test.tsx:87-175` identifies the start screen by the heading "Grajek";
  a new start title would break it unless the shell test anchors on something else.
- Eight e2e specs (month, instruments, weekly-goal, badges, progress-card, practice-time,
  played-minutes, notifications) and `src/App.test.tsx:126-136,388,408` assume one journal page.

## What we're NOT doing
- Atlas groups marked "Koncepcja · etap 2/3/4": Dorosły i grupa (adult, parentSignup,
  teacherSignup, parent, teacher, invite, child, member, student, shared), Nuty i oferta
  (scorelib, score, offer, offerDetails), Kursy i twórcy (catalog, course, lesson, creator, locale).
- No change to logic, stores, IndexedDB schema, audio, service worker, push or the server.
- No copy rewrite: existing texts (copy.ts files and the literals tests pin) win over the atlas
  sample texts. Atlas texts are used only for elements that do not exist today (kickers, new
  link labels, section titles, the start title "Jak dziś gramy?").
- No copying of the atlas prototype JS or its inline-string rendering; no new dependency.
- The hidden note-recognition spike (`?spike=nuty`, `src/spike-nuty/**`) keeps its look; `Staff.tsx`
  stays where it is and is only wrapped in a panel by melodia.
- No pixel-baseline screenshot tests and no committed screenshots.

## Implementation Approach
One shared layer first, then parallel screen areas. Increment 1 adds the tokens to the
Tailwind v4 `@theme` in `src/index.css`, builds every presentational component the atlas
repeats in `src/ui/` (one file per component, a barrel `src/ui/index.ts`, unit tests, and the
catalogue in `src/ui/README.md`), moves `Stepper` there, and rebuilds the shell around an
`AppFrame` that owns the top bar, the mode accent and the safe-area padding. The mode is
derived from the route in the shell, so screens never set colours. The route contract for the
two restructures (journal sections, weekly report route) is defined in increment 1 too, so no
area increment needs to touch routing.

Increment 1 makes a few small **seam edits** in files that later belong to an area, so its own
build stays green and the areas stay file-disjoint: the Stepper import line in
`src/graj/GrajScreen.tsx` and `src/dograj/DograjScreen.tsx`; in `src/App.tsx` the outer
`<main>` becomes a `<div>` (the frame owns the landmark), the duplicate `<UpdateBanner />` goes,
and an optional, still unused `section` prop is accepted. These are the only edits increment 1
makes outside its owned list; from then on each of those files belongs to exactly one area.

Areas 2-5 are siblings stacked on increment 1 only. Each owns an explicit list of folders,
tests and e2e specs, rebuilds its screens as small presentational components named for what
they show (hooks and stores stay where they are), adjusts only the tests whose markup or
navigation legitimately changes, and adds its own screenshot script. **No area edits a
shared-layer file** (`src/ui/**`, `src/index.css`, `src/start/StartShell.tsx`, `src/start/route.ts`
and their tests, `src/main.tsx`, `index.html`, `vite.config.ts`, `playwright*.config.ts`,
`e2e/screens/capture.ts`, `e2e/design-smoke.spec.ts`). An area that needs a component, variant
or token that is missing stops and returns `Status: blocked` with a question for the
orchestrator; it never adds a local copy or a local style override.

Alternatives rejected: a re-skin that keeps the one-page journal (drops the restructure the
request asks for, and the screenshots could not match the atlas); expanding journal sections
in place (a different screen from the one drawn); one increment per screen group without a
shared layer (duplicates the primitives five times, which the request forbids).

## Increments
| # | Name | Phases | Depends on | User-visible | Status | PR |
|---|---|---|---|---|---|---|
| 1 | A1 Shared UI layer and app shell | 1-4 | — | yes | in-progress | — |
| 2 | A2 Start and journal | 5-8 | 1 | yes | pending | — |
| 3 | A3 Play and melody | 9-11 | 1 | yes | pending | — |
| 4 | A4 Play along | 12-13 | 1 | yes | pending | — |
| 5 | A5 Together and app status | 14-15 | 1 | yes | pending | — |

Increments 2-5 are siblings: each is stacked on increment 1 only and they run in parallel in
separate worktrees. Their owned lists below are disjoint.

### File ownership
| Increment | Owns (edits only these) |
|---|---|
| 1 | `src/ui/**` (new), `src/index.css`, `src/main.tsx`, `src/start/StartShell.tsx`, `src/start/StartShell.test.tsx`, `src/start/route.ts`, `src/start/route.test.ts`, `src/graj/Stepper.tsx` (deleted), `index.html`, `vite.config.ts`, `playwright.screens.config.ts` (new), `e2e/screens/capture.ts` (new), `e2e/screens/shell.screens.ts` (new), `e2e/design-smoke.spec.ts` (new); seam edits only: `src/App.tsx`, `src/graj/GrajScreen.tsx`, `src/dograj/DograjScreen.tsx` |
| 2 | `src/App.tsx`, `src/App.test.tsx`, `src/start/StartScreen.tsx`, `src/start/entries.ts`, `src/start/copy.ts`, `src/start/index.ts`, `src/start/*` new files except the shell/route files, `src/profile/**`, `src/practice/**`, `src/month/**`, `src/weekly-goal/**`, `src/badges/**`, `src/weekly-report/**`, `src/progress-card/**`, `src/instruments/**`, `src/played-minutes/**`, `src/practice-time/**`, `src/reminder/**`, `src/push/**`; e2e: `badges`, `instruments`, `month`, `notifications`, `played-minutes`, `practice-backdating`, `practice-time`, `practice`, `profile`, `progress-card`, `weekly-goal`, `weekly-report` specs; `e2e/screens/start-journal.screens.ts` |
| 3 | `src/graj/**` (minus the deleted Stepper), `src/melodia/**`, `src/snapshot/**`; e2e: `graj.spec.ts`, `melodia.spec.ts`; `e2e/screens/play-melody.screens.ts` |
| 4 | `src/dograj/**`; e2e: `dograj.spec.ts`, `dograj-track.spec.ts`; `e2e/screens/play-along.screens.ts` |
| 5 | `src/together/**`, `src/pwa/**`; e2e: `razem.spec.ts`, `update.spec.ts`, `offline.spec.ts`, `installability.spec.ts`; `e2e/screens/together-app.screens.ts` |
| none | `src/spike-nuty/**`, `src/storage/**`, `src/hosting/**`, `src/test/**`, `src/vite-env.d.ts`, `e2e/spike-nuty-narrow.spec.ts`, `functions/**` stay untouched |

Areas may *import* from another area's modules as today (Graj reads `played-minutes` copy,
Dograj uses `progress-card` sharing), but never edit them.

### Cross-area contracts (kept by the owning area, relied on by others' specs)
- Start screen (A2): buttons whose names start with "Graj", contain "Dograj się", "Razem";
  link "Dziennik ćwiczeń" to `#dziennik`.
- Profile welcome (A2): h1 "Grajek" and the greeting "Cześć! Tu zapiszesz swoje ćwiczenia na
  instrumencie." on `#dziennik` before a profile exists (`e2e/offline.spec.ts`, `e2e/update.spec.ts`).
- Shell (A1): button "Strona główna" in the top bar on every route except start
  (`e2e/graj.spec.ts:129`).
- Graj (A3): button "Sprawdź melodię" leads to `#melodia` through `onCheckMelody`.

## Critical Implementation Details
- **Mode from the route.** `routeMode(route)`: start, graj, melodia → `play` (pine, lime);
  dograj → `along` (pine, clay); razem → `together` (pine, sky); dziennik, tydzien → `journal`
  (milk background, ink text, pine primary button, accent `#d9e8c5`). `AppFrame` sets
  `data-mode` and the `--accent` variable; components read `var(--accent)`, never a mode prop.
- **Kicker without text collisions.** The mode/group kicker above the h1 is rendered by
  `ScreenHeader` from a `kicker` prop through `data-kicker` + CSS `content: attr(data-kicker)`
  so it adds no DOM text that `getByText('Razem')`-style queries could also match; the h1 stays
  the accessible name.
- **Layout.** Below 700 px the frame fills the screen (safe-area padding 22 px minimum, no
  outer radius); from 700 px up it is a centred card, max-width 500 px, radius 30 px, on the
  paper background, as in the atlas `.stage .phone`.
- **Focus.** Global `:focus-visible` outline 3 px `#e28345`, offset 3 px (atlas).
- **Copy.** Existing texts win; new texts go into the owning area's `copy.ts`, never inline.
- **e2e on this machine.** The bare `pnpm` shim is broken; start the preview yourself
  (`corepack pnpm build && corepack pnpm preview`) and Playwright reuses it
  (`reuseExistingServer` is on outside CI). Do not change `playwright.config.ts`.

## Shared component catalogue
Implementers check this list (and the living copy in `src/ui/README.md`) before adding anything.
All live in `src/ui/<Name>.tsx` and are exported from `src/ui/index.ts`. Atlas ids are the
`#<id>` pages of `design/grajek-ekrany.html`.

| Component | File | Props (contract) | Atlas screens |
|---|---|---|---|
| `AppFrame` | `src/ui/AppFrame.tsx` | `mode: Mode`, `home?: { label: string; onClick(): void }` (absent on start: shows the "Start" kicker instead), `children` | every page (`.phone`, `.bar`) |
| `Mode` type + `MODE_LABEL` | `src/ui/mode.ts` | `'play' \| 'along' \| 'together' \| 'journal'` | theme per group |
| `ScreenHeader` | `src/ui/ScreenHeader.tsx` | `title: ReactNode`, `kicker?: string`, `id?: string`, `level?: 1 \| 2` (default 1) | every page (`.k` + `h1`) |
| `Lead` | `src/ui/Lead.tsx` | `children` (paragraph, 86 % opacity) | pick, listen, import, profile, goal, badges |
| `Art` | `src/ui/Art.tsx` | `kicker?: string`, `value: ReactNode` (big), `children?` (caption, slot for BeatBar/Waveform), `rings?: boolean`, `as?: 'div' \| 'section'`, `aria-*`, `data-testid` passthrough | home hero, week, play (chord), listen, answer, snap, mcount, mplay, mresult, base, count, record, take, playback, export, together, room, joined, sync, ensemble, ended, journal, logged, badges, progress, micMinutes, update, offline |
| `Panel` | `src/ui/Panel.tsx` | `tone?: 'accent' \| 'light' \| 'plain'`, `as?: 'div' \| 'section'`, `aria-*`, `children` | melody/mplay/mresult (staff), snap (light), settings blocks |
| `Button` | `src/ui/Button.tsx` | `variant?: 'primary' \| 'outline'` (default primary), all `<button>` props; min-height 47, radius 12, full width | every page (`.btn`, `.line`) |
| `LinkButton` | `src/ui/Button.tsx` | same variants, `<a>` props | home, journal links, week |
| `HeroLink` | `src/ui/HeroLink.tsx` | `title`, `caption`, `onClick` or `href` (renders a button or link with Art + rings look) | home (Graj hero) |
| `Tile`, `TileGrid` | `src/ui/Tile.tsx` | `icon`, `title`, `caption`, `tone: 'clay' \| 'sky'`, `onClick`; grid of 2 columns | home (Dograj się, Razem) |
| `Row`, `RowList` | `src/ui/Row.tsx` | `RowList` renders `<dl>`; `Row` `label`, `value`, `valueTestId?` | week, snap, mresult, dsetup, record, take, import, room, joined, ensemble, notify, instruments, month |
| `Notice` | `src/ui/Notice.tsx` | `tone?: 'info' \| 'warn'`, `role?: 'status' \| 'alert'` (default status), `children`; renders nothing visible but keeps the live region when empty if `live` is set | every `~n` state variant |
| `Field`, `TextInput`, `Select`, `TextArea` | `src/ui/Field.tsx` | `Field` = label + control wiring (`label`, `htmlFor`, `hint?`, `error?`); inputs take native props | profile, log, goal, practiceTime, notify, instruments, join, melody (instrument/melody selects where used) |
| `Stepper` | `src/ui/Stepper.tsx` | unchanged contract from `src/graj/Stepper.tsx` (role group, `downLabel`/`upLabel`, `${label}-value` test id) | play/mix, dsetup, host |
| `ChoiceGroup` | `src/ui/ChoiceGroup.tsx` | radiogroup of chips: `label`, `options: {value,label,description?}[]`, `value`, `onChange`, `columns?: 1-4`, `labelHidden?` (role radiogroup/radio, `aria-checked`) | mix/host (style), melody (melody), log (day, minutes, mood), goal (days), base choice, profile instrument |
| `ChoiceGrid` | `src/ui/ChoiceGrid.tsx` | 2-column grid of instrument tiles: `items: {id,label,icon}[]`, `onPick(id)` (buttons, one tap acts) or `value`+`onChange` (radio mode) | pick, dpick, melody pick, profile |
| `ToggleGroup` | `src/ui/ToggleGroup.tsx` | `aria-pressed` button group: `label`, `options`, `selected: Set`, `onToggle` | practiceTime days, notify days |
| `Disclosure` | `src/ui/Disclosure.tsx` | `summary`, `open?`, `onToggle?`, `children` (button with `aria-expanded`/`aria-controls`) | log ("Dodaj więcej"), practiceTime ("Inna pora w wybrane dni") |
| `BeatBar` | `src/ui/BeatBar.tsx` | `beats?: number` (4), `current: number \| null`, `label: string` | play (chord), sync, mcount |
| `Waveform` | `src/ui/Waveform.tsx` | `bars?: number` (35), decorative, `aria-hidden` | listen, base, record, take, playback |
| `WeekStrip` | `src/ui/WeekStrip.tsx` | `days: {key,label,played,today?,action?}[]`, `label` (aria) ; played days marked by a glyph and underline, not colour only | week, journal |
| `Calendar` | `src/ui/Calendar.tsx` | `weekdays: string[]`, `offset: number`, `days: {key,label,played}[]`, `label` | month |
| `ActionList` | `src/ui/ActionList.tsx` | vertical stack with 8 px gap for buttons/links | every page with 2+ actions |

## Phase 1: Tokens, global styles and primitives
### Overview
The design tokens and the leaf components every screen uses.

### Required changes
#### 1. Tokens and global styles
- **File**: `src/index.css`
- **Goal**: replace the blue brand with the atlas palette and base styles.
- **Contract**: `@theme` colours `ink #172e29`, `pine #10352e`, `lime #d2ed96`, `clay #ffbf98`,
  `sky #bcd8ef`, `milk #fffaf0`, `paper #f0ede5`, `line #c4c6b8`, `notice #f9dfad`,
  `notice-ink #352e20`, `played #cbe3b0`, `focus #e28345`, `journal-accent #d9e8c5`; radii
  `card 30px`, `art 18px`, `tile 15px`, `button 12px`, `field 10px`; font stack as now plus the
  mono stack for kickers. Body: paper background, ink text, 16 px base (the 18 px root size goes;
  record any test that measured it). `--color-brand` is removed (grep: no other user).
  Global `:focus-visible` outline per atlas.
- **File**: `index.html`, `vite.config.ts`
- **Goal**: theme colour `#10352e` (pine) so the status bar and splash match the frame.
#### 2. Primitives
- **File**: `src/ui/mode.ts`, `src/ui/ScreenHeader.tsx`, `src/ui/Lead.tsx`, `src/ui/Art.tsx`,
  `src/ui/Panel.tsx`, `src/ui/Button.tsx`, `src/ui/Row.tsx`, `src/ui/Notice.tsx`,
  `src/ui/Field.tsx`, `src/ui/ActionList.tsx`, `src/ui/index.ts`
- **Goal**: the catalogue rows above for these files, styled with the tokens only
  (no raw hex in components).
- **Contract**: props as in the catalogue; every component forwards `className`-free props only
  (no style escape hatch, so screens cannot restyle); `aria-*` and `data-testid` pass through.
- **File**: `src/ui/*.test.tsx` (one per component)
- **Goal**: roles, names, variants, passthrough of `data-testid`/`aria-*`, kicker not in text
  content.

### Success criteria
#### Automated
- `corepack pnpm vitest run src/ui` passes
- `corepack pnpm typecheck` and `corepack pnpm lint` pass
- `grep -rn "#[0-9a-fA-F]\{6\}" src/ui --include=*.tsx` finds no raw colour
#### Manual
- Button, Art, Row and Notice rendered side by side match the atlas `.btn`, `.art`, `.row`, `.notice`

## Phase 2: Composite components and the catalogue
### Overview
The remaining shared components, `Stepper` moved into `src/ui`, and the living catalogue.

### Required changes
#### 1. Composites
- **File**: `src/ui/Stepper.tsx`, `src/ui/ChoiceGroup.tsx`, `src/ui/ChoiceGrid.tsx`,
  `src/ui/ToggleGroup.tsx`, `src/ui/Disclosure.tsx`, `src/ui/BeatBar.tsx`, `src/ui/Waveform.tsx`,
  `src/ui/WeekStrip.tsx`, `src/ui/Calendar.tsx`, `src/ui/Tile.tsx`, `src/ui/HeroLink.tsx`,
  `src/ui/index.ts`, `src/ui/*.test.tsx`
- **Goal**: catalogue rows above. `Stepper` keeps its exact a11y contract and test id so the
  Graj, Dograj and Together tests keep passing.
- **Contract**: `WeekStrip` and `Calendar` mark played days with a non-colour cue (glyph or
  underline, atlas `.played`); `ChoiceGroup` and `ChoiceGrid` (radio mode) render
  `role="radiogroup"`/`role="radio"` with `aria-checked`.
#### 2. Stepper move (seam)
- **File**: `src/graj/Stepper.tsx` (deleted), `src/graj/GrajScreen.tsx`, `src/dograj/DograjScreen.tsx`
- **Goal**: the two import lines point to `../ui/index.ts`; nothing else in those files changes.
#### 3. Catalogue
- **File**: `src/ui/README.md`
- **Goal**: the same table as "Shared component catalogue" plus the rule: area code composes
  these; a missing component or variant is added here by the shared-layer owner, never locally.

### Success criteria
#### Automated
- `corepack pnpm vitest run src/ui src/graj src/dograj src/together` passes
- `test ! -e src/graj/Stepper.tsx`
- every component exported by `src/ui/index.ts` has a row in `src/ui/README.md` (a check script or a vitest test reading both files)
#### Manual
- WeekStrip and Calendar match the atlas `#week`/`#journal` strip and `#month` grid

## Phase 3: App shell, mode accent and route contract
### Overview
`AppFrame` around every route, the mode from the route, the journal-section and weekly-report
routes, and the seam edits in `App.tsx`.

### Required changes
#### 1. Frame
- **File**: `src/ui/AppFrame.tsx`, `src/ui/AppFrame.test.tsx`
- **Goal**: the phone card with the top bar ("/// Grajek" logo as text, not a heading; on start
  the "Start" kicker, elsewhere the home control) and the mode accent.
- **Contract**: renders the single `<main>` landmark; home control is a `<button>` with the label
  given (the shell passes `HOME` = "Strona główna"); `data-mode` on the root.
#### 2. Routes
- **File**: `src/start/route.ts`, `src/start/route.test.ts`
- **Goal**: new route `tydzien`; `dziennik/<section>` parses to `dziennik`; journal section helpers;
  route → mode and route → kicker.
- **Contract**: `Route` adds `'tydzien'`; `JOURNAL_SECTIONS = ['miesiac','cel','pora','przypomnienia','instrumenty','minuty','odznaki','karta'] as const`;
  `type JournalSection`; `journalSection(hash): JournalSection | null` (unknown slug → `null` = hub);
  `journalHash(section: JournalSection | null): string`; `routeMode(route): Mode`;
  `routeKicker(route): string` (Start i postęp, Graj, Sprawdź melodię, Dograj się, Razem, Dziennik).
  The module keeps importing nothing but types (it is in the main chunk).
#### 3. Shell
- **File**: `src/start/StartShell.tsx`, `src/start/StartShell.test.tsx`
- **Goal**: every route rendered inside `AppFrame` with its mode; `#dziennik` renders
  `<App practiceStore section={journalSection(hash)} />` without `onHome` (the top bar has the
  home button); `#tydzien` renders `WeeklyReportCard` from `src/weekly-report`; one
  `<UpdateBanner />` for all routes. The shell test anchors the start screen on the
  "Dziennik ćwiczeń" link (`LOG_LINK`) instead of the h1, so area 2 may retitle the start screen.
#### 4. Seam in the journal container
- **File**: `src/App.tsx`
- **Goal**: outer `<main>` → `<div>`; drop its `<UpdateBanner />`; accept optional
  `section?: JournalSection | null` (unused until increment 2). No other change.

### Success criteria
#### Automated
- `corepack pnpm vitest run src/start src/ui src/App.test.tsx` passes
- `corepack pnpm test`, `corepack pnpm typecheck`, `corepack pnpm lint`, `corepack pnpm build` pass
- the full e2e suite passes (`corepack pnpm exec playwright test`, preview started as in Critical Implementation Details)
#### Manual
- Each route shows the right accent: start/graj/melodia lime, dograj clay, razem sky, dziennik and tydzien light

## Phase 4: Design smoke spec and screenshot harness
### Overview
A cheap, stable e2e check of the shell and the tooling the areas use for screenshots.

### Required changes
#### 1. Smoke spec
- **File**: `e2e/design-smoke.spec.ts`
- **Goal**: for `./`, `./#graj`, `./#melodia`, `./#dograj`, `./#razem`, `./#dziennik`, `./#tydzien`:
  `[data-mode]` has the expected mode, the computed `--accent` equals the token, the body uses
  the paper/pine palette, every visible `button` in the frame is at least 47 px high, and the
  "Strona główna" button is present on all routes but start. No pixel baselines.
#### 2. Screenshot harness
- **File**: `playwright.screens.config.ts`, `e2e/screens/capture.ts`, `e2e/screens/shell.screens.ts`
- **Goal**: a separate Playwright config (same web server and `Pixel 7` device as the suite,
  `testDir: e2e/screens`, `testMatch: **/*.screens.ts`, so `playwright test` never runs these)
  and a helper with `shot(page, area, name)` (full-page PNG of the app) and
  `atlasShot(page, area, atlasId)` (opens `context/changes/nowy-wyglad-ekranow/design/grajek-ekrany.html#<atlasId>`
  by file URL and captures only `#phone`). Output dir: `$SCREENSHOT_DIR` when set, else
  `<main checkout>/.worktrees/_screenshots/nowy-wyglad-ekranow/<area>/` (main checkout =
  parent of `git rev-parse --path-format=absolute --git-common-dir`). Files are never committed;
  the helper refuses an output dir inside the current worktree's tracked tree.
  `shell.screens.ts` captures each route's empty frame and the atlas `#home`.

### Success criteria
#### Automated
- `corepack pnpm exec playwright test e2e/design-smoke.spec.ts` passes
- `corepack pnpm exec playwright test -c playwright.screens.config.ts e2e/screens/shell.screens.ts` writes PNGs under `.worktrees/_screenshots/nowy-wyglad-ekranow/shell/` of the main checkout and `git status --porcelain` shows none
#### Manual
- Shell screenshots compared with the atlas: top bar, kicker, margins and card shape match

## Phase 5: Start screen and weekly report (increment 2)
### Overview
The atlas `#home` and `#week`. Uses only `src/ui`; edits no shared-layer file (if something is
missing, stop and return a blocked question to the orchestrator).

### Required changes
#### 1. Start
- **File**: `src/start/StartScreen.tsx`, `src/start/entries.ts`, `src/start/copy.ts`,
  new presentational files in `src/start/` (e.g. `ModeEntries.tsx`)
- **Goal**: h1 "Jak dziś gramy?", Graj as `HeroLink` (rings), Dograj się and Razem as `Tile`s,
  outline links "Dziennik ćwiczeń" (`#dziennik`) and "Poprzedni tydzień" (`#tydzien`); the weekly
  report card leaves the start screen. Entry names keep the cross-area contract.
#### 2. Weekly report page
- **File**: `src/weekly-report/WeeklyReportCard.tsx` (+ small parts), its test, `e2e/weekly-report.spec.ts`
- **Goal**: atlas `#week`: Art with the minutes, WeekStrip, rows, program note, "Na start"-style
  action; states empty and read error as `Notice`. Spec reaches it through the start link.

### Success criteria
#### Automated
- `corepack pnpm vitest run src/start src/weekly-report` passes
- `corepack pnpm exec playwright test e2e/weekly-report.spec.ts` passes
- `git diff --name-only feat/nowy-wyglad-ekranow/1...HEAD | grep -E '^(src/ui/|src/index.css|src/start/(StartShell|route))'` is empty
#### Manual
- Screens match atlas `#home`, `#week`, `#week~0`, `#week~1`

## Phase 6: Profile and journal hub (increment 2)
### Overview
The atlas `#profile`, `#journal`, `#log`, `#logged`. Shared-layer files are not edited; a
missing piece is a blocked question to the orchestrator.

### Required changes
#### 1. Journal container
- **File**: `src/App.tsx`, `src/App.test.tsx`
- **Goal**: show the hub when `section` is `null`, else that section's view with a "Wróć do
  dziennika" outline link to `#dziennik`; profile state stays lifted here. The `onHome` prop and
  its button go (the shell has the home button). `NotificationsPanel` stays on the create-profile
  screen.
- **Contract**: section ids from `JOURNAL_SECTIONS`; hub links built with `journalHash`.
#### 2. Profile and hub
- **File**: `src/profile/**`, `src/practice/**`
- **Goal**: create profile as atlas `#profile` (Lead, Field, ChoiceGrid in radio mode, Notice);
  hub = h1 "Cześć, <name>!", goal Art ("Cel tygodnia"), `WeekStrip` (WeekView rebuilt on it, its
  log-a-past-day action kept), "Zagrałem!" opening `LogPractice` in place, saved status, badge
  celebration status, then outline links to the eight sections. `LogPractice` as atlas `#log`
  (ChoiceGroup day/minutes/mood, Disclosure "Dodaj więcej"); the saved message as `#logged`.
  The class-name assertions in `WeekView.test.tsx` become role/aria assertions.
- **File**: e2e `profile`, `practice`, `practice-backdating` specs (only if markup changed)

### Success criteria
#### Automated
- `corepack pnpm vitest run src/App.test.tsx src/profile src/practice` passes
- `corepack pnpm exec playwright test e2e/profile.spec.ts e2e/practice.spec.ts e2e/practice-backdating.spec.ts e2e/offline.spec.ts e2e/update.spec.ts` passes
#### Manual
- Screens match atlas `#profile`, `#journal`, `#log`, `#logged`

## Phase 7: Journal sections — month, goal, practice time, reminders (increment 2)
### Overview
Section views `miesiac`, `cel`, `pora`, `przypomnienia`. No shared-layer edits; missing pieces
go back to the orchestrator as a blocked question.

### Required changes
#### 1. Sections
- **File**: `src/month/**` (Calendar from `src/ui`; class assertion in `MonthCard.test.tsx:57`
  becomes a role/aria one), `src/weekly-goal/**` (`#goal` incl. reached and offer states),
  `src/practice-time/**` (`#practiceTime`, ToggleGroup, Disclosure for per-day times),
  `src/push/**`, `src/reminder/**` (`#notify` incl. its five states)
- **Goal**: each section is its own view composed of `src/ui`; disclosure toggles that only
  existed to fold the one-page journal go.
- **File**: e2e `month`, `weekly-goal`, `practice-time`, `notifications` specs
- **Goal**: open the section from the hub link instead of the in-page toggle.

### Success criteria
#### Automated
- `corepack pnpm vitest run src/month src/weekly-goal src/practice-time src/push src/reminder src/App.test.tsx` passes
- `corepack pnpm exec playwright test e2e/month.spec.ts e2e/weekly-goal.spec.ts e2e/practice-time.spec.ts e2e/notifications.spec.ts` passes
#### Manual
- Screens match atlas `#month`, `#goal` (and `~0..2`), `#practiceTime`, `#notify` (and `~0..4`)

## Phase 8: Journal sections — instruments, minutes, badges, card; screenshots (increment 2)
### Overview
Section views `instrumenty`, `minuty`, `odznaki`, `karta`, and the area's screenshots. No
shared-layer edits; missing pieces go back to the orchestrator as a blocked question.

### Required changes
#### 1. Sections
- **File**: `src/instruments/**`, `src/played-minutes/**` (`#micMinutes`), `src/badges/**`
  (`#badges`, empty state), `src/progress-card/**` (`#progress`)
- **File**: e2e `instruments`, `played-minutes`, `badges`, `progress-card` specs
#### 2. Screenshots
- **File**: `e2e/screens/start-journal.screens.ts`
- **Goal**: app and atlas shots for every atlas page and state of the groups Start i postęp and
  Dziennik, using `e2e/screens/capture.ts`.

### Success criteria
#### Automated
- `corepack pnpm vitest run src/instruments src/played-minutes src/badges src/progress-card` passes
- `corepack pnpm test`, `corepack pnpm typecheck`, `corepack pnpm lint`, `corepack pnpm build` pass
- `corepack pnpm exec playwright test e2e/instruments.spec.ts e2e/played-minutes.spec.ts e2e/badges.spec.ts e2e/progress-card.spec.ts` passes
- `corepack pnpm exec playwright test -c playwright.screens.config.ts e2e/screens/start-journal.screens.ts` writes the PNGs to `.worktrees/_screenshots/nowy-wyglad-ekranow/start-journal/` of the main checkout, none tracked
#### Manual
- Phone-width screenshots of the area compared to the atlas pages: layout, colours, spacing match

## Phase 9: Graj (increment 3)
### Overview
Atlas `#pick`, `#play` (+ states), `#mix`, `#listen`, `#answer`. Composes `src/ui` only; a
missing component or variant is a blocked question to the orchestrator, never a local copy.

### Required changes
#### 1. Graj screen
- **File**: `src/graj/GrajScreen.tsx` split into presentational files named for what they show
  (e.g. `InstrumentPicker.tsx`, `ChordArt.tsx`, `HintNotes.tsx`, `SettingsView.tsx`,
  `MicStatus.tsx`, `AnswerPhase.tsx`, `SessionActions.tsx`), `src/graj/GrajScreen.test.tsx`, `src/graj/copy.ts`
- **Goal**: pick = Lead + `ChoiceGrid` + "Sprawdź melodię" outline; play = chord `Art` (the
  biggest element, `chord` test id, BeatBar where the session exposes the beat), hint notes,
  an outline line "<style> · <bpm> BPM · <key>-dur ⚙" that opens the settings view (style
  `ChoiceGroup`, `Stepper`s), mic status `Notice`, answer game as the listen/answer Art,
  "Skończ" primary. Views are local state, no new routes. All test ids, radio names and
  statuses stay.

### Success criteria
#### Automated
- `corepack pnpm vitest run src/graj` passes
- `corepack pnpm exec playwright test e2e/graj.spec.ts` passes
#### Manual
- Screens match atlas `#pick`, `#play`, `#play~0`, `#play~1`, `#mix`, `#listen`, `#answer`

## Phase 10: Snapshot and melody check (increment 3)
### Overview
Atlas `#snap` (+ states) and the Sprawdź melodię group. Shared-layer files are not edited.

### Required changes
#### 1. Snapshot
- **File**: `src/snapshot/SnapshotCard.tsx` (+ parts), `src/snapshot/SnapshotCard.test.tsx`
- **Goal**: light `Panel` with Art (minutes), `RowList`, suggestion `Lead`; region "Migawka" kept;
  the class assertions at `SnapshotCard.test.tsx:59-62` become structure/role ones. Graj ended
  view (`src/graj/`) composes it with "Graj jeszcze raz" and the save-failed Notice.
#### 2. Melody check
- **File**: `src/melodia/MelodyCheckScreen.tsx` split into parts (e.g. `MelodyPicker.tsx`,
  `StaffPanel.tsx` wrapping `spike-nuty/Staff.tsx` in a `Panel`, `CountIn.tsx` on `Art` + `BeatBar`,
  `MelodyResult.tsx` with `RowList`), its test, `e2e/melodia.spec.ts` only if markup changed
- **Goal**: atlas `#melody`, `#mcount`, `#mplay`, `#mresult` and states; region "Nuty" keeps
  its VexFlow `svg`. `src/spike-nuty/**` is not edited.

### Success criteria
#### Automated
- `corepack pnpm vitest run src/snapshot src/melodia src/graj` passes
- `corepack pnpm exec playwright test e2e/melodia.spec.ts e2e/graj.spec.ts` passes
#### Manual
- Screens match atlas `#snap` (+ `~0..3`), `#melody` (+ `~0..1`), `#mcount`, `#mplay`, `#mresult` (+ `~0..1`)

## Phase 11: Play and melody screenshots (increment 3)
### Overview
Screenshot script for the area.

### Required changes
- **File**: `e2e/screens/play-melody.screens.ts`
- **Goal**: app and atlas shots of every page and reachable state of the groups Graj and
  Sprawdź melodię (fake mic as the existing specs do).

### Success criteria
#### Automated
- `corepack pnpm test`, `corepack pnpm typecheck`, `corepack pnpm lint`, `corepack pnpm build` pass
- `corepack pnpm exec playwright test -c playwright.screens.config.ts e2e/screens/play-melody.screens.ts` writes the PNGs to `.worktrees/_screenshots/nowy-wyglad-ekranow/play-melody/` of the main checkout, none tracked
#### Manual
- Phone-width screenshots of the area compared to the atlas pages: layout, colours, spacing match

## Phase 12: Dograj się screens (increment 4)
### Overview
Atlas group Dograj się. Composes `src/ui` only; a missing component or variant is a blocked
question to the orchestrator, never a local copy.

### Required changes
#### 1. Dograj
- **File**: `src/dograj/DograjScreen.tsx` split into presentational files (e.g.
  `BaseChoice.tsx` (`#base`), `TrackImport.tsx` (`#import`, `#deltrack`), `InstrumentPick.tsx`
  (`#dpick`), `RecordSetup.tsx` (`#dsetup`), `CountIn.tsx` (`#count`), `Recording.tsx` (`#record`),
  `TakeView.tsx` (`#take`, `#playback`, `#export`, `#delete`), `TakesList.tsx` (`#takes`)),
  `src/dograj/copy.ts`, `src/dograj/DograjScreen.test.tsx`, `src/dograj/DograjTrackScreen.test.tsx`,
  `e2e/dograj.spec.ts`, `e2e/dograj-track.spec.ts` (only where markup changes)
- **Goal**: Art with `Waveform` for base/record/take, `RowList` for setup, `ChoiceGroup` for the
  base radiogroup and style, `Stepper`s, inline confirmations as Notice + buttons. Keep the
  radiogroup names, radio counts, `timer`/`track-file` test ids, statuses and alerts.

### Success criteria
#### Automated
- `corepack pnpm vitest run src/dograj` passes
- `corepack pnpm exec playwright test e2e/dograj.spec.ts e2e/dograj-track.spec.ts` passes
#### Manual
- Screens match atlas `#base`, `#import` (+ `~0..3`), `#dpick`, `#dsetup` (+ `~0..2`), `#count`, `#record`, `#takes`, `#take` (+ `~0..1`), `#playback` (+ `~0`), `#export` (+ `~0..1`), `#delete`, `#deltrack`

## Phase 13: Play along screenshots (increment 4)
### Overview
Screenshot script for the area.

### Required changes
- **File**: `e2e/screens/play-along.screens.ts`
- **Goal**: app and atlas shots of every page and reachable state of the group Dograj się.

### Success criteria
#### Automated
- `corepack pnpm test`, `corepack pnpm typecheck`, `corepack pnpm lint`, `corepack pnpm build` pass
- `corepack pnpm exec playwright test -c playwright.screens.config.ts e2e/screens/play-along.screens.ts` writes the PNGs to `.worktrees/_screenshots/nowy-wyglad-ekranow/play-along/` of the main checkout, none tracked
#### Manual
- Phone-width screenshots of the area compared to the atlas pages: layout, colours, spacing match

## Phase 14: Razem (increment 5)
### Overview
Atlas group Razem. Composes `src/ui` only; a missing component or variant is a blocked question
to the orchestrator, never a local copy.

### Required changes
#### 1. Together
- **File**: `src/together/TogetherScreen.tsx` split into parts (e.g. `TogetherIntro.tsx`
  (`#together`), `RoomSettings.tsx` (`#host`), `RoomCode.tsx` (`#room`, `#joined`),
  `JoinForm.tsx` (`#join`), `SyncCountdown.tsx` (`#sync`, `BeatBar`), `Ensemble.tsx`
  (`#ensemble`), `SessionEnded.tsx` (`#ended`)), `src/together/copy.ts`,
  `src/together/TogetherScreen.test.tsx`, `e2e/razem.spec.ts` (only where markup changes)
- **Goal**: the local Stepper copy and local button strings go (use `src/ui`); read-only settings
  via `RowList` keeping the `Styl-value`/`Tempo-value`/`Tonacja-value` test ids; the join input
  keeps the label "Masz kod?"; `room-code`, `waiting`, `chord`, `next-chord`, `bar` test ids stay.

### Success criteria
#### Automated
- `corepack pnpm vitest run src/together` passes
- `corepack pnpm exec playwright test e2e/razem.spec.ts` passes
- `grep -n "function Stepper" src/together` finds nothing
#### Manual
- Screens match atlas `#together`, `#host`, `#room`, `#join` (+ `~0`), `#joined`, `#sync`, `#ensemble`, `#ended`

## Phase 15: App status bar (update, offline) and screenshots (increment 5)
### Overview
Atlas `#update` (+ state) and `#offline` as one non-blocking bottom app-status bar, plus the
area's screenshots. Shared-layer files are not edited.

### Required changes
#### 1. Status bar
- **File**: `src/pwa/UpdateBanner.tsx` (+ new `src/pwa/useOnline.ts`, `src/pwa/OfflineNote.tsx`),
  `src/pwa/copy.ts`, `src/pwa/UpdateBanner.test.tsx`, new tests, `e2e/update.spec.ts`,
  `e2e/offline.spec.ts`
- **Goal**: the component the shell already renders shows a light `Panel` bar: the update prompt
  ("Jest nowa wersja" + "Odśwież", unchanged behaviour) or, when `navigator.onLine` is false, a
  short offline note (atlas `#offline` wording: local features keep working). It never blocks
  the screen. The update bar takes priority when both apply.
#### 2. Screenshots
- **File**: `e2e/screens/together-app.screens.ts`
- **Goal**: app and atlas shots of the groups Razem and Aplikacja.

### Success criteria
#### Automated
- `corepack pnpm vitest run src/pwa` passes
- `corepack pnpm test`, `corepack pnpm typecheck`, `corepack pnpm lint`, `corepack pnpm build` pass
- `corepack pnpm exec playwright test e2e/update.spec.ts e2e/offline.spec.ts e2e/installability.spec.ts` passes
- `corepack pnpm exec playwright test -c playwright.screens.config.ts e2e/screens/together-app.screens.ts` writes the PNGs to `.worktrees/_screenshots/nowy-wyglad-ekranow/together-app/` of the main checkout, none tracked
#### Manual
- Phone-width screenshots of the area compared to the atlas pages (`#update`, `#update~0`, `#offline` and Razem): layout, colours, spacing match

## Testing Strategy
- Unit (Vitest + Testing Library): every `src/ui` component has its own test; area tests keep
  their role/name/test-id contracts and change only where markup or navigation legitimately
  changes (the three class-name assertions become role/aria ones; journal tests navigate by
  `section`).
- e2e (Playwright, Pixel 7): the implementer runs only the specs it owns or changed; the reviewer
  runs the full suite once. `e2e/design-smoke.spec.ts` is the cheap visual guard (tokens, mode,
  button height); no pixel baselines (fonts differ between machines and baselines would have to
  be committed).
- Screenshots: per area, a `*.screens.ts` script under the separate config writes app and atlas
  PNGs to the main checkout's `.worktrees/_screenshots/nowy-wyglad-ekranow/<area>/`; the
  orchestrator's screenshot workers compare them. Never committed.
- Ownership check per area: `git diff --name-only <increment-1 branch>...HEAD` lists only files
  from the area's owned list.

## Performance Notes
`src/start/route.ts` stays import-free (main chunk). `src/ui` has no dependency; melodia keeps
VexFlow in its lazy chunk.

## References
- Design: `context/changes/nowy-wyglad-ekranow/design/grajek-ekrany.html`
- Shell and routes: `src/start/StartShell.tsx`, `src/start/route.ts`, `src/App.tsx`
- Archived changes that built the screens: `context/archive/2026-12-07-graj-z-podkladem`,
  `context/archive/2026-12-08-dograj-sie-do-podkladu`, `context/archive/2026-12-07-razem-w-jednym-pokoju`,
  `context/archive/2026-12-08-sprawdz-melodie`, `context/archive/2026-10-11-szybka-aktualizacja-pwa`

## Progress

### Phase 1: Tokens, global styles and primitives
#### Automated
- [x] 1.1 `corepack pnpm vitest run src/ui` passes — a63f2ce
- [x] 1.2 `corepack pnpm typecheck` and `corepack pnpm lint` pass — a63f2ce
- [x] 1.3 `grep -rn "#[0-9a-fA-F]\{6\}" src/ui --include=*.tsx` finds no raw colour — a63f2ce
#### Manual
- [ ] 1.4 Button, Art, Row and Notice rendered side by side match the atlas `.btn`, `.art`, `.row`, `.notice`

### Phase 2: Composite components and the catalogue
#### Automated
- [x] 2.1 `corepack pnpm vitest run src/ui src/graj src/dograj src/together` passes — 03c9070
- [x] 2.2 `test ! -e src/graj/Stepper.tsx` — 03c9070
- [x] 2.3 every component exported by `src/ui/index.ts` has a row in `src/ui/README.md` (a check script or a vitest test reading both files) — 03c9070
#### Manual
- [ ] 2.4 WeekStrip and Calendar match the atlas `#week`/`#journal` strip and `#month` grid

### Phase 3: App shell, mode accent and route contract
#### Automated
- [x] 3.1 `corepack pnpm vitest run src/start src/ui src/App.test.tsx` passes — 89c8f80
- [x] 3.2 `corepack pnpm test`, `corepack pnpm typecheck`, `corepack pnpm lint`, `corepack pnpm build` pass — 89c8f80
- [x] 3.3 the full e2e suite passes (`corepack pnpm exec playwright test`, preview started as in Critical Implementation Details) — 89c8f80
#### Manual
- [ ] 3.4 Each route shows the right accent: start/graj/melodia lime, dograj clay, razem sky, dziennik and tydzien light

### Phase 4: Design smoke spec and screenshot harness
#### Automated
- [x] 4.1 `corepack pnpm exec playwright test e2e/design-smoke.spec.ts` passes — 7e9987a
- [x] 4.2 `corepack pnpm exec playwright test -c playwright.screens.config.ts e2e/screens/shell.screens.ts` writes PNGs under `.worktrees/_screenshots/nowy-wyglad-ekranow/shell/` of the main checkout and `git status --porcelain` shows none — 7e9987a
#### Manual
- [ ] 4.3 Shell screenshots compared with the atlas: top bar, kicker, margins and card shape match

### Phase 5: Start screen and weekly report (increment 2)
#### Automated
- [ ] 5.1 `corepack pnpm vitest run src/start src/weekly-report` passes
- [ ] 5.2 `corepack pnpm exec playwright test e2e/weekly-report.spec.ts` passes
- [ ] 5.3 `git diff --name-only feat/nowy-wyglad-ekranow/1...HEAD | grep -E '^(src/ui/|src/index.css|src/start/(StartShell|route))'` is empty
#### Manual
- [ ] 5.4 Screens match atlas `#home`, `#week`, `#week~0`, `#week~1`

### Phase 6: Profile and journal hub (increment 2)
#### Automated
- [ ] 6.1 `corepack pnpm vitest run src/App.test.tsx src/profile src/practice` passes
- [ ] 6.2 `corepack pnpm exec playwright test e2e/profile.spec.ts e2e/practice.spec.ts e2e/practice-backdating.spec.ts e2e/offline.spec.ts e2e/update.spec.ts` passes
#### Manual
- [ ] 6.3 Screens match atlas `#profile`, `#journal`, `#log`, `#logged`

### Phase 7: Journal sections — month, goal, practice time, reminders (increment 2)
#### Automated
- [ ] 7.1 `corepack pnpm vitest run src/month src/weekly-goal src/practice-time src/push src/reminder src/App.test.tsx` passes
- [ ] 7.2 `corepack pnpm exec playwright test e2e/month.spec.ts e2e/weekly-goal.spec.ts e2e/practice-time.spec.ts e2e/notifications.spec.ts` passes
#### Manual
- [ ] 7.3 Screens match atlas `#month`, `#goal` (and `~0..2`), `#practiceTime`, `#notify` (and `~0..4`)

### Phase 8: Journal sections — instruments, minutes, badges, card; screenshots (increment 2)
#### Automated
- [ ] 8.1 `corepack pnpm vitest run src/instruments src/played-minutes src/badges src/progress-card` passes
- [ ] 8.2 `corepack pnpm test`, `corepack pnpm typecheck`, `corepack pnpm lint`, `corepack pnpm build` pass
- [ ] 8.3 `corepack pnpm exec playwright test e2e/instruments.spec.ts e2e/played-minutes.spec.ts e2e/badges.spec.ts e2e/progress-card.spec.ts` passes
- [ ] 8.4 `corepack pnpm exec playwright test -c playwright.screens.config.ts e2e/screens/start-journal.screens.ts` writes the PNGs to `.worktrees/_screenshots/nowy-wyglad-ekranow/start-journal/` of the main checkout, none tracked
#### Manual
- [ ] 8.5 Phone-width screenshots of the area compared to the atlas pages: layout, colours, spacing match

### Phase 9: Graj (increment 3)
#### Automated
- [ ] 9.1 `corepack pnpm vitest run src/graj` passes
- [ ] 9.2 `corepack pnpm exec playwright test e2e/graj.spec.ts` passes
#### Manual
- [ ] 9.3 Screens match atlas `#pick`, `#play`, `#play~0`, `#play~1`, `#mix`, `#listen`, `#answer`

### Phase 10: Snapshot and melody check (increment 3)
#### Automated
- [ ] 10.1 `corepack pnpm vitest run src/snapshot src/melodia src/graj` passes
- [ ] 10.2 `corepack pnpm exec playwright test e2e/melodia.spec.ts e2e/graj.spec.ts` passes
#### Manual
- [ ] 10.3 Screens match atlas `#snap` (+ `~0..3`), `#melody` (+ `~0..1`), `#mcount`, `#mplay`, `#mresult` (+ `~0..1`)

### Phase 11: Play and melody screenshots (increment 3)
#### Automated
- [ ] 11.1 `corepack pnpm test`, `corepack pnpm typecheck`, `corepack pnpm lint`, `corepack pnpm build` pass
- [ ] 11.2 `corepack pnpm exec playwright test -c playwright.screens.config.ts e2e/screens/play-melody.screens.ts` writes the PNGs to `.worktrees/_screenshots/nowy-wyglad-ekranow/play-melody/` of the main checkout, none tracked
#### Manual
- [ ] 11.3 Phone-width screenshots of the area compared to the atlas pages: layout, colours, spacing match

### Phase 12: Dograj się screens (increment 4)
#### Automated
- [ ] 12.1 `corepack pnpm vitest run src/dograj` passes
- [ ] 12.2 `corepack pnpm exec playwright test e2e/dograj.spec.ts e2e/dograj-track.spec.ts` passes
#### Manual
- [ ] 12.3 Screens match atlas `#base`, `#import` (+ `~0..3`), `#dpick`, `#dsetup` (+ `~0..2`), `#count`, `#record`, `#takes`, `#take` (+ `~0..1`), `#playback` (+ `~0`), `#export` (+ `~0..1`), `#delete`, `#deltrack`

### Phase 13: Play along screenshots (increment 4)
#### Automated
- [ ] 13.1 `corepack pnpm test`, `corepack pnpm typecheck`, `corepack pnpm lint`, `corepack pnpm build` pass
- [ ] 13.2 `corepack pnpm exec playwright test -c playwright.screens.config.ts e2e/screens/play-along.screens.ts` writes the PNGs to `.worktrees/_screenshots/nowy-wyglad-ekranow/play-along/` of the main checkout, none tracked
#### Manual
- [ ] 13.3 Phone-width screenshots of the area compared to the atlas pages: layout, colours, spacing match

### Phase 14: Razem (increment 5)
#### Automated
- [ ] 14.1 `corepack pnpm vitest run src/together` passes
- [ ] 14.2 `corepack pnpm exec playwright test e2e/razem.spec.ts` passes
- [ ] 14.3 `grep -n "function Stepper" src/together` finds nothing
#### Manual
- [ ] 14.4 Screens match atlas `#together`, `#host`, `#room`, `#join` (+ `~0`), `#joined`, `#sync`, `#ensemble`, `#ended`

### Phase 15: App status bar (update, offline) and screenshots (increment 5)
#### Automated
- [ ] 15.1 `corepack pnpm vitest run src/pwa` passes
- [ ] 15.2 `corepack pnpm test`, `corepack pnpm typecheck`, `corepack pnpm lint`, `corepack pnpm build` pass
- [ ] 15.3 `corepack pnpm exec playwright test e2e/update.spec.ts e2e/offline.spec.ts e2e/installability.spec.ts` passes
- [ ] 15.4 `corepack pnpm exec playwright test -c playwright.screens.config.ts e2e/screens/together-app.screens.ts` writes the PNGs to `.worktrees/_screenshots/nowy-wyglad-ekranow/together-app/` of the main checkout, none tracked
#### Manual
- [ ] 15.5 Phone-width screenshots of the area compared to the atlas pages (`#update`, `#update~0`, `#offline` and Razem): layout, colours, spacing match
