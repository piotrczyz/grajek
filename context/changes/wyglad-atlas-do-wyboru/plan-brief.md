# Atlas design as a selectable alternative look — Plan Brief
Full plan: `plan.md` · request: `change.md` · main-design mapping: `design-map.md` · atlas spec: `design/grajek-ekrany.html`

## What & why
Users can pick a second look of Grajek, the atlas design, in their journal; the poster design on
main stays the default and is not restyled. The switch is instant (no reload, no lost state) and
remembered on the device. Only the presentation differs; logic, copy, storage and routes stay single.

## Starting point
Poster is CSS (`src/design/poster.css`) plus Tailwind utilities with poster tokens, written inside
each screen; two `<main>` frames (`StartShell.tsx:47`, `App.tsx:56`); unscoped globals in
`src/index.css:19-30`. Screens hold their own state. An approved atlas component layer and approved
atlas screen work exist on `feat/nowy-wyglad-ekranow/1..5`, but cut from an older main with global
CSS, so they are ported, not merged.

## Desired end state
Default and unknown stored value → poster, identical to today apart from the selector. Atlas →
every stage-1 screen in the atlas look with the same flows, texts, roles and test ids; existing
e2e passes in both designs; atlas CSS never touches poster.

## Complexity
HIGH — a runtime design switch across ~20 screen components in 12 feature folders, a ported
component layer with scoped tokens, a persistence key, and four parallel increments under strict
file ownership. Skipped: rs-research (Jev p=0.24; two read-only inventories covered the code),
rs-frame (Jev p=0.17; the request states an outcome, not a cause).

## Key decisions made
| Decision | Choice | Why | Source |
|---|---|---|---|
| Research step | skipped | shape clear; mapping done by two read-only inventories (`design-map.md`) | Jev (p=0.24) |
| Framing step | skipped | request states the outcome | Jev (p=0.17) |
| Areas | 1 foundation; A2 start + report + journal/profile; A3 graj + melodia + snapshot; A4 dograj; A5 together + pwa | request split | Orchestrator |
| Area dependencies | A2-A5 stacked on 1 only, parallel, file-disjoint | request | Orchestrator |
| Switch granularity | same container per screen; early return to a stateless `<Screen>.atlas.tsx` view after the last hook; poster JSX literally unchanged | only option that keeps state for free and leaves poster untouched; full hook/view split, CSS-only skin and a shared primitive kit rejected | Consult |
| Nested containers (journal) | never early-return above stateful children; leaf views and design-dependent classes on the same elements | `App.tsx:68-100` → `ProfileScreen.tsx:84-133` → cards would remount | Auto |
| Preference storage | key `design` in the `profile` object store, no migration; load failure/unknown → poster | request names the storage contract; `weeklyGoal` key precedent (`profileStore.ts:9-11`) | Consult |
| First paint | provider renders nothing until the read settles, 500 ms fallback to poster, late result still applies | no flash for atlas users; bounded delay | Consult |
| Provider default | context default `poster`, `initialDesign` prop for tests | existing unit tests render without a provider | Consult |
| Naming | switch in `src/design-choice/`; atlas set in `src/atlas/` (classes `atlas-*`, tokens `--color-atlas-*`, scope `html[data-design="atlas"]`); poster stays `src/design/` | no clash, areas own their `*.atlas.tsx` by folder | Consult |
| Atlas journal | same single page and card order, no hub, no new routes | routing stays shared; old hub broke `graj.spec.ts:119-126`, `dograj.spec.ts:113-120` | Consult |
| Weekly report | atlas `week` = existing `#raport` (no `#tydzien`) | route exists on main (`route.ts`) | Auto |
| Release | selector visible from increment 1; merge the stack together | switch checks need it reachable; a hidden flag would need a later shared edit | Consult |
| Frame | `DesignFrame`: one `<main>` for both designs, children at a stable index, atlas top bar before them; poster output byte-identical | state survives the switch; one-`<main>` contract (`App.test.tsx:140-148`) | Auto |
| Home/back controls | stay in each screen's view with the poster role and name; atlas top bar has brand + kicker only | "Strona główna" is a button on the journal and a link on the report (`StartShell.test.tsx:166-218`) | Auto |
| Mode accent | `data-atlas-mode` from the route: play (start, graj, melodia), along (dograj), together (razem), journal (dziennik, profil, raport) | atlas section themes | Auto |
| Atlas tokens reach the update bar | variables on `html[data-design="atlas"]` | old review inc-1 F1 | Auto |
| Atlas Stepper | separate `src/atlas/Stepper.tsx`, same contract; poster `src/graj/Stepper.tsx` untouched | no edit to poster; A3-A5 parallel | Auto |
| Selector | journal section "Wygląd aplikacji", radios "Plakat" (domyślny) / "Atlas", after `InstrumentsCard`, profile state only | request: in the profile area | Auto |
| Selector save failure | the choice applies for the session, no error shown | preference is cosmetic; like the telemetry switch (`spike-nuty/telemetry/settings.ts`) | Auto |
| Atlas pages without app state | not built (stages 2-4, `offline`, sub-pages needing new flow steps) | no behaviour change between designs | Auto |
| Copy | existing texts win; atlas-only texts (e.g. "Jak dziś gramy?") as new constants in the owner's `copy.ts` | keep copy and test contracts | Auto |
| Playwright port | `E2E_PORT` (default 4173) for baseURL, preview `--port --strictPort`, webServer url; owned by 1; A2-A5 use 4174-4177 | parallel implementers | Auto |
| e2e for atlas | one atlas flow spec per area entered by hash URL; existing specs stay on poster and unedited | no cross-area coupling; no doubled suite | Auto |
| Screenshots | separate config; `poster-*`, `atlas-*`, `ref-*` at 390 × 844 in `<main checkout>/.worktrees/_screenshots/wyglad-atlas-do-wyboru/<area>/`, never committed | request | Auto |
| Docs language | `design-system.md` section *Dwa wyglądy* and the AGENTS.md line in Polish | both files are Polish | Auto |
| Missing shared piece | the area stops, `Status: blocked`, question to the orchestrator | request | Orchestrator |
| Old atlas branches | port markup into the new views; never cherry-pick | cut from `d22b592`; main screens changed 100-190 lines each | Auto |

## Scope
In: the switch, the selector, the atlas shared set, atlas views for start, weekly report, journal and
profile creation, Graj, snapshot, melody check, Dograj się, Razem, update bar.
Out: any poster restyle; new routes or journal hub; stage 2-4 groups; offline note; logic, store,
audio, service worker changes; pixel baselines; spike screen.

## Architecture / Approach
`DesignProvider` (in `main.tsx`) reads the preference and sets `html[data-design]`; `useDesign()`
lets every container return its atlas view after its hooks; `DesignFrame` keeps one stable `<main>`.
Atlas CSS lives entirely under the `html[data-design="atlas"]` scope with `atlas-` names.

## Increments at a glance
| # | Delivers | Depends on | User-visible | Key risk |
|---|---|---|---|---|
| 1 | switch, storage, frame, selector, `src/atlas/`, port env, switch e2e, screenshot harness, docs | — | yes | atlas CSS leaking into poster |
| 2 | atlas start, report, journal, profile creation, 12 cards | 1 | yes | largest; journal composition must not remount |
| 3 | atlas Graj, snapshot, melody check | 1 | yes | many test ids in Graj |
| 4 | atlas Dograj się | 1 | yes | 763-line container, ~20 states |
| 5 | atlas Razem, update bar | 1 | yes | bar must not cover actions |

## Phases at a glance
| Phase | Increment | Delivers | Key risk |
|---|---|---|---|
| 1 | 1 | type, store, provider, gate | blank first paint |
| 2 | 1 | `src/atlas/` scoped | token leak |
| 3 | 1 | DesignFrame, selector, shell/App wiring | poster DOM change |
| 4 | 1 | port env, switch spec, harness, docs | screenshot path from worktrees |
| 5-8 | 2 | start + report, journal top + log, cards, e2e + shots | test churn |
| 9-11 | 3 | Graj + snapshot, melody, e2e + shots | — |
| 12-13 | 4 | Dograj, e2e + shots | state count |
| 14-15 | 5 | Razem + update bar, e2e + shots | — |
Prerequisites: `corepack pnpm` (bare `pnpm` broken here); preview started by hand before e2e.

## Open risks & assumptions
- Until all areas land, atlas shows poster views inside the atlas frame (poster tokens are absent
  there, so they look off). Merge the stack together.
- An area may need a shared piece increment 1 did not foresee; it blocks and the orchestrator extends 1.
- The 500 ms gate fallback could show poster briefly to an atlas user on a very slow device.

## Success criteria (summary)
Unit, lint, typecheck, build, the full existing e2e suite (poster) and the per-area atlas specs
green; existing poster test assertions unedited; per-area screenshots of both designs compared with
the atlas; PR descriptions carry the design-system.md check items.
