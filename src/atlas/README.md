# src/atlas: the atlas design (alternative look)

Every presentational component of the atlas look lives here. The atlas is the alternative to the
default poster look (`src/design/`, `context/foundation/design-system.md`); the user picks it in the
journal and `DesignFrame` (`src/design-choice/`) renders it. Atlas ids are the `#<id>` pages of
`design/grajek-ekrany.html`. Nothing in this folder may change how the poster look renders.

**Rules**

- Area code composes these components inside `<Screen>.atlas.tsx` views. A view never defines its
  own button, card, notice, field, chip or stepper styling, and never passes `className` or `style`
  (components do not accept them).
- A missing component, variant, token or frame feature is added here (increment 1 / the shared-layer
  owner), never locally. An area that needs one stops and asks the orchestrator.
- Colours come from the atlas tokens in `src/atlas/atlas.css` (`--color-atlas-*`, `--radius-atlas-*`,
  `--font-atlas-*`, mode variables `--atlas-*`). The mode (`play`, `along`, `together`, `journal`) is
  derived from the route and set as `data-atlas-mode` on the frame; components read
  `var(--atlas-accent)`, never a mode prop.
- Every element rule (`html` font size, `body`, focus ring, disabled buttons, fonts) is scoped under
  `html[data-design="atlas"]`; component classes are prefixed `atlas-`. No rule matches while the
  poster look is active.
- Every component is exported from `src/atlas/index.ts` and has a row below (a test checks it).
- `aria-*`, `role`, `id` and `data-testid` pass through on the container components (`Art`, `Panel`,
  `BeatBar`, `RowList`, `Notice`, `Notes`, via the shared `Passthrough` type, `role` excluded where the component fixes it); the controls take the native props of the element they render.

## Catalogue

| Component | File | Props (contract) | Atlas screens |
|---|---|---|---|
| `AtlasTopBar` | `AtlasTopBar.tsx` | `route: Route`. The "/// Grajek" brand and the group label (CSS generated content, "Start" on the start route). Rendered by `DesignFrame` inside the one `<main>`; views never render it. | every page (`.bar`) |
| `AtlasMode` type, `ATLAS_MODE_LABEL`, `atlasMode(route)` | `mode.ts` | `'play' \| 'along' \| 'together' \| 'journal'`; `play`: start, graj, melodia; `along`: dograj; `together`: razem; `journal`: dziennik, profil, raport | theme per group |
| `atlasKicker(route)`, `KickerContext` | `kicker.ts` | the group label above the title of a route; `DesignFrame` provides it through `KickerContext` | every page (`.k`) |
| `ScreenHeader` | `ScreenHeader.tsx` | `title: ReactNode`, `kicker?: string` (omit it: the frame's route kicker is used), `id?`, `level?: 1 \| 2` (default 1). The kicker is CSS generated content, not DOM text. | every page (`.k` + `h1`) |
| `Lead` | `Lead.tsx` | `children` (paragraph, 86 % opacity) | pick, listen, import, profile, goal, badges |
| `Art` | `Art.tsx` | `kicker?`, `value: ReactNode` (big), `children?` (caption, or a slot for `BeatBar` / `Waveform`), `rings?`, `as?: 'div' \| 'section'`, `aria-*`, `role`, `id`, `data-testid` | home hero, week, play (chord), listen, answer, snap, mcount, mplay, mresult, base, count, record, take, playback, export, together, room, joined, sync, ensemble, ended, journal, logged, badges, progress, micMinutes, update, offline |
| `Panel` | `Panel.tsx` | `tone?: 'accent' \| 'light' \| 'plain'` (default accent), `as?: 'div' \| 'section'`, `aria-*`, `role`, `id`, `data-testid`, `children` | melody/mplay/mresult (staff), snap (light), settings blocks |
| `Button` | `Button.tsx` | `variant?: 'primary' \| 'outline'` (default primary), every native `<button>` prop except `className`/`style`; `type` defaults to `button`; min-height 47, radius 12, full width | every page (`.btn`, `.line`) |
| `LinkButton` | `Button.tsx` | same variants, native `<a>` props | home, journal links, week |
| `HeroLink` | `HeroLink.tsx` | `title`, `caption`, `aria-label?`, and `onClick` (button) or `href` (link); Art look with rings. Accessible name starts with the title. | home (Graj hero) |
| `Tile`, `TileGrid` | `Tile.tsx` | `Tile`: `icon?`, `title`, `caption?`, `tone: 'clay' \| 'sky'`, `onClick` (a button). `TileGrid`: two columns, 8 px gap. | home (Dograj się, Razem) |
| `Row`, `RowList` | `Row.tsx` | `RowList` renders a `<dl>` (`aria-*`, `role`, `id`, `data-testid`); `Row`: `label`, `value`, `valueTestId?` (on the `<dd>`) | week, snap, mresult, dsetup, record, take, import, room, joined, ensemble, notify, instruments, month |
| `Notice` | `Notice.tsx` | `tone?: 'info' \| 'warn'`, `role?: 'status' \| 'alert'` (default status), `live?: boolean`, `aria-*`, `id`, `data-testid`, `children?`. Empty: renders nothing; empty and `live`: an invisible live region, so a message added later is announced. | every `~n` state variant |
| `Field`, `TextInput`, `Select`, `TextArea` | `Field.tsx` | `Field`: `label`, `htmlFor`, `hint?`, `error?` (ids `<htmlFor>-hint` / `<htmlFor>-error`; error is `role=alert`), `children` = the control. The inputs take native props (`TextInput` `type` defaults to `text`). | profile, log, goal, practiceTime, notify, instruments, join, melody |
| `AtlasStatusBar` | `AtlasStatusBar.tsx` | `children`, `aria-*`, `role`, `id`, `data-testid`; a light strip in normal flow after the frame (the frame leaves room: `#root` is a flex column in atlas), bottom safe-area padding; for the update bar | pwa (update bar) |
| `Stepper` | `Stepper.tsx` | `label`, `value`, `downLabel`, `upLabel`, `onDown`, `onUp`, `downDisabled`, `upDisabled`; role group named by `label`; value test id `${label}-value`. Atlas twin of `src/graj/Stepper.tsx` (same contract); atlas views use this one. | play/mix, dsetup, host |
| `ChoiceGroup` | `ChoiceGroup.tsx` | `label`, `options: {value,label,description?,accessibleName?}[]` (`accessibleName` sets the radio's `aria-label` when the description is only a hint), `value: string \| null`, `onChange(value)`, `columns?: 1-4` (default 2), `labelHidden?`; role radiogroup/radio, `aria-checked`, arrow keys (shared helper `radioKeys.ts`) | mix/host (style), melody (melody), log (day, minutes, mood), goal (days), base choice, profile instrument |
| `ChoiceGrid` | `ChoiceGrid.tsx` | `items: {id,label,icon?}[]` and either `onPick(id)` (buttons, one tap acts) or `value` + `onChange(id)` + `label?` (radiogroup of radios, arrow keys move the choice) | pick, dpick, melody pick, profile |
| `InstrumentPicker` | `InstrumentPicker.tsx` | `titleId`, `title`, `lead`, `choices: {label,icon?}[]`, `onChoose(label)`, `children?` (after the grid, e.g. a back button). `ScreenHeader` (id = `titleId`) + `Lead` + `ChoiceGrid` (id = label); generic, imports nothing from an area folder. | pick, dpick (instrument step) |
| `ToggleGroup` | `ToggleGroup.tsx` | `label`, `options: {value,label}[]`, `selected: ReadonlySet<string>`, `onToggle(value)`; `aria-pressed` buttons in a named group | practiceTime days, notify days |
| `Disclosure` | `Disclosure.tsx` | `summary`, `open?` + `onToggle?(open)` (controlled; uncontrolled when `open` is absent), `children` (rendered only while open); button with `aria-expanded` / `aria-controls` | log ("Dodaj więcej"), practiceTime ("Inna pora w wybrane dni") |
| `BeatBar` | `BeatBar.tsx` | `beats?` (4), `current: number \| null` (1-based beat that sounds; `null` = none), `label` (accessible name), `aria-*`, `id`, `data-testid` (no `role`); `role="img"` | play (chord), sync, mcount |
| `Notes` | `Notes.tsx` | `items: string[]` (a `<ul>` with one `<li>` per note, the atlas ` · ` separator drawn by CSS so each item is the bare note), `aria-*`, `id`, `data-testid`; the big chord-tones line (atlas `.notes`: 28 px, weight 720, tracking .05em) | play (chord hint), answer |
| `Waveform` | `Waveform.tsx` | `bars?` (35); decorative, `aria-hidden` | listen, base, record, take, playback |
| `WeekStrip` | `WeekStrip.tsx` | `days: {key,label,played,today?,name?,action?: {name,onClick}}[]`, `label` (accessible name of the list). `name` is the spoken name of the day (`aria-label` of the `<li>`). Played days: glyph ♪, underline and tint, `data-played="true"` on the `<li>`; `today` sets `aria-current="date"`; `action` makes the day a button named `action.name`. | week, journal |
| `Calendar` | `Calendar.tsx` | `weekdays: string[]`, `offset: number` (empty cells before day 1), `days: {key,label,played,name?,today?}[]`, `label` (accessible name of the `<ul>`). `name` is the spoken name of the day (`aria-label` of the `<li>`); `today` sets `aria-current="date"`. Played days bold + underlined + tinted, `data-played="true"` on the `<li>`. | month |
| `ActionList` | `ActionList.tsx` | `children`: a vertical stack with an 8 px gap for buttons and links | every page with 2+ actions |
| `DesignPicker` (atlas look) | `src/design-choice/DesignPicker.tsx` | the journal's "Wygląd aplikacji" selector, built from `ChoiceGroup`; the poster look of it lives in the same file | profile |

## How the pieces fit

- **Frame and kicker.** `DesignFrame` (`src/design-choice/`) renders one `<main class="atlas-frame"
  data-atlas-mode=...>` per route, with `AtlasTopBar` first and the route kicker in `KickerContext`.
  Inside it `<ScreenHeader title="..."/>` picks up the kicker; pass `kicker` only to override it.
- **Views.** A screen container keeps its hooks and returns its atlas view after its last hook when
  `useDesign()` is `atlas`; the view is stateless and composes this folder.
- **Screenshots.** `playwright.screens.config.ts` runs `e2e/screens/*.screens.ts`; use
  `shot` / `atlasShot` from `e2e/screens/capture.ts`.
