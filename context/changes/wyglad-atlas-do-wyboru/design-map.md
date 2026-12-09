# Design map: what the main ("poster") design implements

Mapped on `origin/main` 8573663 (PR #49 redesign, PR #50 design-system doc). Standard:
`context/foundation/design-system.md` ("Grajek — Plakat, który gra"); rules: `AGENTS.md`.
Atlas page ids are the `#<id>` pages of `design/grajek-ekrany.html` (this folder).
In this change the main design is called **poster** (the code's own prefix) and the alternative
**atlas**.

## 1. How the poster design is built

- **No React component kit.** The look is CSS classes in `src/design/poster.css` (~490 lines) plus
  Tailwind utilities in each screen, coloured by `@theme` tokens in `src/index.css:5-17`
  (`bg-poster-yellow`, `text-poster-on-paper`, `bg-poster-surface`, `border-poster-line`,
  `text-poster-ink`, `border-poster-highlight`). The only shared React pieces are
  `src/graj/Stepper.tsx` (used by Graj, Dograj, Razem) and `src/start/WeekStaff.tsx` (Start, report).
- **Frame.** `src/start/StartShell.tsx:47` renders `<main key={route} className="poster-app poster-app--<route>">`
  for start, graj, melodia, dograj, razem, raport; graj/melodia/dograj/razem are wrapped in
  `<div className="poster-route">`. `#dziennik` and `#profil` render `src/App.tsx`, which has its own
  `<main className="poster-app poster-app--journal">` (`App.tsx:56`). `UpdateBanner` is a sibling of
  `<main>` in both (`StartShell.tsx:71`, `App.tsx:121`).
- **Per-route colour** by modifier class: `.poster-app--graj` dark ink (flips back to paper on
  `:has(.graj-ended)`), `.poster-app--dograj` cobalt, `.poster-app--razem` yellow, the rest paper.
- **Tokens** (custom properties on `.poster-app`, `poster.css:1-12`): `--poster-paper #ecebf3`,
  `--poster-ink #16141f`, `--poster-text`, `--poster-surface #fff`, `--poster-line`,
  `--poster-muted #55516a`, `--poster-highlight #bd371e`, `--poster-red #ff4b2b`,
  `--poster-blue #2b4bff`, `--poster-yellow #ffc531`, `--poster-display` (Bricolage Grotesque).
  `@theme`: `--font-sans` (Instrument Sans), `--color-brand #1e3a8a`, `--color-poster-*`.
  Fonts: `src/design/fonts.css`.
- **Globals a second design must not inherit or break** (`src/index.css:19-30`): `html {font-size:18px}`,
  `html:has(.poster-app) {font-size:16px}`, `html, body, #root {height:100%}`,
  `body {overflow:hidden; background:#1e3a8a; color:#fff; font-family: var(--font-sans)}`. Poster tokens
  exist only inside `.poster-app`; `.poster-route` rules are NOT scoped under `.poster-app`.
- **Motion**: `@keyframes poster-reveal`, `poster-confirm` behind `prefers-reduced-motion: no-preference`
  (`poster.css:460-480`); press-down `:active` block for all action classes.

## 2. Shared patterns (poster catalogue)

| Group | Classes / pieces | Used by |
|---|---|---|
| Layout | `.poster-app`, `.poster-app--<route>`, `.poster-route`, `.poster-report`, `.journal-layout` (boxes direct `section, form, ul, button` children), `.start-screen` | shell, App, report, start |
| Actions | `.poster-action` (red, 3 px ink border, offset shadow), `.poster-button`, `.poster-back` (round 44 px "←" with aria-label), `.start-play`, `.start-tile(-record/-together)`, `.graj-actions button`, `.graj-melody-link`, `.dograj-record`, `.profile-options button` | all screens |
| Panels / cards | `.poster-panel`, `.poster-summary(-feature/-suggestion)`, `.graj-chord(-value)`, `.room-panel`, `.dograj-tracks`, `.dograj-take`, journal card boxing | graj, snapshot, report, dograj, razem, journal |
| Headers | `.poster-screen-header`, `.start-header`, `.journal-header`, `.poster-wordmark`, `.poster-profile-pill`, `.profile-setup-header` | all |
| Pills / notes | `.snapshot-notes`, `.graj-next`, `.graj-listening`, `.poster-program-note`, `.room-code` | graj, snapshot, razem |
| Staff | `WeekStaff` + `.week-staff*`, `.poster-summary-feature .week-staff-*` | start, report |
| Controls | `Stepper` + `.poster-stepper`; radios styled per screen with Tailwind (`rounded-2xl border-2`, `aria-checked` → `bg-poster-yellow`) | graj, dograj, razem, journal |
| Decoration | `.start-stage(-bars)`, `.dograj-track-wave`, `.dograj-track-input[data-recording]`, profile instrument shapes | start, dograj, profile |
| Outside the system | `UpdateBanner` (plain Tailwind, `bg-white`, `bg-amber-300`, fixed bottom) | every route |

Journal cards (`LogPractice`, `WeekView`, `WeeklyGoalCard`, `BadgesCard`, `ShareCardButton`,
`PlayedMinutesCard`, `PracticeTimeCard`, `MonthCard`, `InstrumentsCard`, `AddInstrumentForm`,
`ReminderDays`, `NotificationsPanel`) use no poster.css component class; they are Tailwind +
poster tokens inside `.journal-layout`. Class assertions in tests: only `WeekView.test.tsx:27-59`,
`MonthCard.test.tsx:57` (`bg-poster-*`).

## 3. Screens, owners and atlas counterparts

| Route | Container (state lives in) | Poster view | Atlas pages | Area |
|---|---|---|---|---|
| `''` start | `start/StartScreen.tsx` (2 useState + load effect) | same file, `WeekStaff` | `home` | A2 |
| `#raport` | `weekly-report/WeeklyReportCard.tsx` (2 useState) | same file, back is an `<a href="#">` "Strona główna" | `week` | A2 |
| `#dziennik`, `#profil` | `App.tsx` (profile load, retry), `profile/ProfileScreen.tsx` (8 useState), `profile/CreateProfileScreen.tsx` | same files + 12 journal cards (above) | `profile`, `journal`, `log`, `logged`, `month`, `goal`, `practiceTime`, `notify`, `instruments`, `micMinutes`, `badges`, `progress` | A2 |
| `#graj` | `graj/GrajScreen.tsx` (5 useState; machine in `graj/session.ts`) | same file: picker, playing, ended branches, `HintPanel`, `Stepper` | `pick`, `play`, `mix`, `listen`, `answer` | A3 |
| (in Graj) | `snapshot/SnapshotCard.tsx` | same file | `snap` | A3 |
| `#melodia` | `melodia/MelodyCheckScreen.tsx` (7 useState, ~150 lines inline logic; lazy) | same file, `spike-nuty/Staff.tsx` | `melody`, `mcount`, `mplay`, `mresult` | A3 |
| `#dograj` | `dograj/DograjScreen.tsx` (~20 useState; take machine in `dograj/session.ts`) | same file | `base`, `import`, `dpick`, `dsetup`, `count`, `record`, `takes`, `take`, `playback`, `export`, `delete`, `deltrack` | A4 |
| `#razem`, `#razem/<code>` | `together/TogetherScreen.tsx` (9 useState; machine in `together/session.ts`) | same file, `ReadOnlySettings` | `together`, `host`, `room`, `join`, `joined`, `sync`, `ensemble`, `ended` | A5 |
| every route | `pwa/UpdateBanner.tsx` (`useSyncExternalStore`) | same file | `update` | A5 |

Atlas groups out of scope: Dorosły i grupa, Nuty i oferta, Kursy i twórcy (stages 2-4). Atlas
page `offline` has no counterpart in the app (no offline UI exists) and is not built.

## 4. Test contracts the views must keep (both designs)

Cross-area e2e dependencies (a spec of one area clicks an element another area renders):

| Spec | Depends on | Rendered by (area) |
|---|---|---|
| `graj.spec.ts:89-126`, `dograj.spec.ts:74-120`, `dograj-track.spec.ts:79`, `razem.spec.ts:59-60`, `melodia.spec.ts:19-27` | start buttons `/^Graj/`, `/Dograj się/`, `/Razem/`; link "Dziennik ćwiczeń" | `StartScreen` (A2) |
| `graj.spec.ts:119-126`, `dograj.spec.ts:113-120` | create-profile form on `#dziennik` (label "Jak masz na imię? Może być pseudonim.", radio "Gitara", "Gotowe") and `region "Zagrane minuty"` on the journal landing page | `CreateProfileScreen`, `PlayedMinutesCard` (A2) |
| `weekly-report.spec.ts:69-109` | start link "Raport tygodnia", report link "Strona główna", then "Dziennik ćwiczeń" | A2 only |
| `melodia.spec.ts:31,54` | URL `#melodia` ↔ `#graj`, Graj button "Sprawdź melodię" | A3 only |
| `offline.spec.ts`, `update.spec.ts` | heading level 1 "Na czym grasz?" on `#dziennik` | A2 |
| graj, dograj, razem specs | test ids `Tempo-value`, `Tonacja-value`, `Styl-value` (Stepper / ReadOnlySettings), `chord`; names "Wróć", "Skończ" | A3, A4, A5 each in own files; atlas `Stepper` (inc 1) keeps `${label}-value` |

Unit contracts: one `<main>` per route (`App.test.tsx:140-148` expects it empty while loading);
`#dziennik` back control is a **button** named "Strona główna" (`StartShell.test.tsx:166-175`,
`App.test.tsx:521-534`), `#raport` back control a **link** named "Strona główna" with `href="#"`
(`StartShell.test.tsx:208-218`); start heading "Grajek" and link "Dziennik ćwiczeń" `href="#dziennik"`
(`StartShell.test.tsx:83-91`); journal card order "Zagrane minuty" before "Ustal porę ćwiczeń"
(`App.test.tsx:126-138`).
