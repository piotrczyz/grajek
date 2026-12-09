# New visual design of the app screens (stage 1) — Plan Brief
Full plan: `plan.md` · request: `change.md` · design spec: `design/grajek-ekrany.html`

## What & why
Grajek's screens move onto the new design atlas (pine/milk phone card, top bar, one accent per
mode, art cards, rows, notices, 47 px buttons). The app already does everything the atlas shows
for stage 1, so this is a re-skin plus two structural changes the atlas draws: the journal
becomes a hub with section pages, and the weekly report gets its own page.

## Starting point
No shared UI module: button, card, field and notice class strings are copied across ~20 files;
`src/graj/Stepper.tsx` is the only shared component and `TogetherScreen` has a copy of it. The
real shell is `src/start/StartShell.tsx`; `src/App.tsx` is the journal container (one page with
all cards). Tests pin roles, names, test ids and Polish literals, rarely classes.

## Desired end state
Every stage-1 atlas page and state is rebuilt from one `src/ui/` layer; screens are small
presentational components; logic, stores, copy and tests' behaviour contracts unchanged.

## Complexity
HIGH — about 60 atlas pages and states across 20 feature folders, a new shared layer, a shell
rework, a journal restructure with ~8 e2e specs to re-route, and five increments of which four
run in parallel under strict file ownership.

## Key decisions made
| Decision | Choice | Why | Source |
|---|---|---|---|
| Research step | skipped | shape clear from the request and the atlas; three read-only inventories covered the code | Jev (p=0.13) |
| Framing step | skipped | request states an outcome (apply the design), not a cause | Jev (p=0.19) |
| Atlas file | copied verbatim to `design/grajek-ekrany.html`, committed with the plan | reference spec for implementers, reviewers and later runs | Auto |
| Areas | A1 shared UI layer; A2 start + journal; A3 play + melody; A4 play along; A5 together + app; one increment each | split settled with Jev | Orchestrator |
| Area dependencies | A2-A5 stacked on A1 only, parallel, file-disjoint | requirement 3 | Orchestrator |
| App shell owner | `src/start/StartShell.tsx` + `route.ts` go to A1; `src/App.tsx` (+ test) goes to A2 | `App.tsx` is the journal container (`App.tsx:83-110`), the shell is `StartShell.tsx:16-72` | Auto |
| `src/snapshot` | moved from A2 to A3 | rendered only inside Graj (`GrajScreen.tsx:321`), atlas `#snap` is in group Graj | Auto |
| `src/push` | added to A2 | atlas `#notify` source is `push/NotificationsPanel`; only the journal renders it (`App.tsx:12`) | Auto |
| `src/start` split | shell/route files A1; StartScreen, entries, copy, index A2 | start screen is atlas group Start i postęp | Auto |
| Seam edits by A1 | Stepper import lines in `GrajScreen.tsx`/`DograjScreen.tsx`; `App.tsx` main→div, drop duplicate UpdateBanner, optional `section` prop | keeps A1 green and the areas disjoint; A1 is the base of every area | Auto |
| Journal structure | hub at `#dziennik` + section views `#dziennik/<section>`; logging stays in place on the hub; NotificationsPanel stays on the create-profile screen | the request asks for a restructure; the atlas draws a hub; `razem/<code>` already sets the route shape | Consult |
| Weekly report | own route `#tydzien`, linked from start ("Poprzedni tydzień") | atlas `#week` is a separate light page | Auto |
| Route contract | defined wholly in A1 (`JOURNAL_SECTIONS`, `journalSection`, `journalHash`, `routeMode`, `routeKicker`) | areas never touch routing | Auto |
| Mode/accent | derived from the route in the shell (`data-mode`, `--accent`); screens never set colours | atlas themes are per group | Auto |
| Kicker text | rendered via `data-kicker` + CSS `content` | avoids new DOM text colliding with `getByText` queries in specs A1 cannot edit | Auto |
| Copy | existing texts win; atlas texts only for new elements and the start title "Jak dziś gramy?" | request: keep copy contracts | Auto |
| Start title | changes to "Jak dziś gramy?"; A1 re-anchors `StartShell.test` on the "Dziennik ćwiczeń" link | the top bar already shows the brand | Auto |
| Home control | top-bar `<button>` "Strona główna" (HOME) instead of atlas "Na start" link | `e2e/graj.spec.ts:129` and copy contract | Auto |
| Entry controls on start | stay buttons (Graj hero, two tiles) | specs click buttons `/^Graj/`, `/Dograj się/`, `/Razem/` | Auto |
| BPM/key control | keep `Stepper` (moved to `src/ui`), not the atlas select | behaviour and test contract (`${label}-value`, −/+ names) | Auto |
| Graj/Dograj/Razem sub-pages | local view state inside each screen, no new routes | atlas pages there are phases of one session | Auto |
| Calendar, WeekStrip | in `src/ui` although used by one area | named design primitives in the request; reused by week and journal | Auto |
| `Staff.tsx` | stays in `src/spike-nuty`, wrapped in a `Panel` by melodia | also used by the spike; VexFlow stays lazy | Auto |
| Offline view | non-blocking note in the same bottom status bar as the update prompt, in `src/pwa` | no offline UI exists; the shell already renders `UpdateBanner`, so A5 needs no shell edit | Auto |
| Update view | stays a non-modal bar (copy "Jest nowa wersja"/"Odśwież"), restyled | existing behaviour contract (`src/pwa/updates.ts`) | Auto |
| Missing shared piece in an area | stop, `Status: blocked`, question to the orchestrator | requirement 1/3 | Orchestrator |
| Visual smoke spec | yes: `e2e/design-smoke.spec.ts` (mode, accent, button height), no pixel baselines | cheap, stable; baselines would differ per machine and need committing | Auto |
| Screenshots | separate `playwright.screens.config.ts` + `e2e/screens/<area>.screens.ts`, app and atlas shots to the main checkout's `.worktrees/_screenshots/nowy-wyglad-ekranow/<area>/`, never committed | requirement 5 | Auto |
| Theme colour | `index.html`/`vite.config.ts` to pine `#10352e` | installability only checks the hex format (`installability.spec.ts:50,80`) | Auto |
| e2e runs locally | start the preview with `corepack pnpm` first; do not edit `playwright.config.ts` | bare `pnpm` shim broken on this machine; `reuseExistingServer` is on outside CI | Auto |

## Scope
In: atlas groups Start i postęp, Graj, Sprawdź melodię, Dograj się, Razem, Dziennik, Aplikacja.
Out: Dorosły i grupa, Nuty i oferta, Kursy i twórcy (stages 2-4); the spike screen; any logic,
store, audio, service worker or server change; pixel-baseline tests.

## Increments at a glance
| # | Delivers | Depends on | User-visible | Key risk |
|---|---|---|---|---|
| 1 | tokens, `src/ui` + README, shell with top bar and mode accent, route contract, smoke spec, screenshot harness | — | yes | a component missing for an area blocks it later |
| 2 | start, weekly report page, profile, journal hub + 8 sections | 1 | yes | largest increment; ~8 e2e specs re-routed |
| 3 | Graj, snapshot, melody check | 1 | yes | many test ids in Graj must survive the split |
| 4 | Dograj się | 1 | yes | 749-line screen to decompose; radio counts pinned |
| 5 | Razem, update/offline status bar | 1 | yes | offline note is new UI |

## Phases at a glance
| Phase | Increment | Delivers | Key risk |
|---|---|---|---|
| 1 | 1 | tokens, primitives | root font size change |
| 2 | 1 | composites, Stepper move, catalogue | Stepper contract |
| 3 | 1 | AppFrame, routes, shell, App seam | full suite must stay green |
| 4 | 1 | smoke spec, screenshot harness | output path resolution from worktrees |
| 5-8 | 2 | start/week, hub, sections ×2 + screenshots | test churn |
| 9-11 | 3 | Graj, snapshot + melodia, screenshots | — |
| 12-13 | 4 | Dograj, screenshots | — |
| 14-15 | 5 | Razem, status bar + screenshots | — |

## Open risks & assumptions
- Increment 1 cannot foresee every variant; an area may block on a missing piece. The catalogue
  is the contract; a blocked question goes back to the orchestrator, which extends increment 1.
- Between merging increment 1 and the areas, old-style screens sit inside the new frame; each
  increment is still deployable.
- The root font size drops from 18 px to the atlas 16 px; screens get denser.

## Success criteria (summary)
Unit, lint, typecheck, build and e2e green per increment; `src/ui` the only styling source;
per-area screenshots in the git-excluded folder compared to the atlas.
