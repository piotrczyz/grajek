# Dark mode toggle — Plan Brief
Full plan: `context/changes/przelacznik-trybu-ciemnego/plan.md` · issue text: `change.md`

## What & why
Evening visitors find the bright poster look hard on the eyes. Add a dark theme and a sun/moon header toggle that follows the system setting by default and remembers the choice, without a flash of the wrong theme on load.

## Starting point
Colour is already routed through CSS variables (`src/design/poster.css`, `src/index.css`) and Graj already has a dark token set (`poster.css:29-36`). But `--poster-ink` doubles as text, border/shadow and on-brand text, 45 hex literals sit in `poster.css`, and ~14 components use fixed Tailwind palette classes. No theme code exists.

## Desired end state
`<html data-theme>` selects light or dark before first paint; a toggle in the start-screen header flips it; the pick is stored in `localStorage`; all neutral screens are legible and on-spec in both themes.

## Complexity
MEDIUM — the logic is small, but the token split and the conversion of hard-coded colours touch the whole design layer and about 15 components. Skipped: rs-research (the code read for the plan already covers the token layer, headers and persistence precedent; Jev unavailable, decided myself), rs-frame (feature, not a bug; the issue states an outcome, not a cause or fix).

## Key decisions made
| Decision | Choice | Why | Source |
|---|---|---|---|
| Research / framing | Both skipped | Shape clear from the issue and a read of `poster.css`, `index.css`, `StartScreen.tsx`; Jev returned `unavailable` (dry) | Auto |
| Areas | One area A1, cut into 2 stacked increments | Single area given; foundation vs switch keeps each PR reviewable | Orchestrator |
| Dark mapping onto `poster-dark-surface` | paper = `poster-ink` `#16141F`, surface = `poster-dark-surface` `#2A2738`, muted = `poster-dark-muted` `#C9C5DA`, staff = `poster-dark-staff`, text white, line `#807A96`, highlight yellow, shadows black; brand red/blue/yellow unchanged | Generalises what Graj already does (`poster.css:29-36`) and the design-system role "Nocny atrament" | Auto |
| Keep `--poster-ink` constant, add `--poster-edge` for borders/shadows | Split the three jobs of ink | Redefining ink would break text on yellow/red fills (`poster.css:82,129`) | Auto |
| Theme mechanism | `data-theme` on `<html>` + CSS variables; no Tailwind `dark:` | All colour already flows through variables (`index.css:9-15`); one swap re-themes CSS and Tailwind | Auto |
| Persistence | `localStorage` key `grajek.theme` (`light`/`dark`); absent = follow system | Needed synchronously before paint; IndexedDB is async; precedent `spike-nuty/telemetry/settings.ts:3` | Auto |
| Toggle semantics | Binary; first press stores the choice; live system following only while nothing is stored | Issue asks only for toggle + default + memory; no third state needed | Auto |
| No flash | Inline classic script in `<head>` sharing key and rule with the module (parity unit test) | No CSP in `firebase.json`; avoids a wait for the JS bundle | Auto |
| `theme-color` | One meta updated by JS; manifest colour left light | Manifest is static; `e2e/installability.spec.ts:80` expects one meta | Auto |
| Toggle placement | Start-screen header (`.start-header`) only | The only app-level header with the wordmark; sub-screens have back-nav headers; theme applies app-wide | Auto |
| Toggle look and copy | 44 px round button, icon of the next theme, label `Włącz tryb ciemny` / `Włącz tryb jasny` | Reuses `.poster-back` shape, Polish voice per design system | Auto |
| Mode screens | Graj stays dark, Dograj blue and Razem yellow keep identity in both themes; `.graj-ended` follows the theme | Colours are tied to modes in the design system | Auto |
| Module location | Logic in `src/theme/`, CSS in `src/design/` | Repo uses one folder per feature with `index.ts`/`copy.ts` | Auto |
| Increment cut | 1 foundation (inert: nothing sets `data-theme`), 2 the switch | Foundation reviewable alone; light render must stay identical | Auto |

## Scope
In: theme module, dark tokens, token conversion, toggle, no-flash script, tests, design-system doc update. Out: third "system" state, sub-screen toggles, manifest/icons, data/backend.

## Increments at a glance
| # | Delivers | Depends on | User-visible | Key risk |
|---|---|---|---|---|
| 1 | Theme module, dark tokens, hard-coded colours turned into tokens | — | yes | Light render drifting while converting colours |
| 2 | Toggle in header, system default, no-flash, e2e, doc | 1 | yes | Flash on load; contrast gaps in dark |

## Phases at a glance
| Phase | Increment | Delivers | Key risk |
|---|---|---|---|
| 1 | 1 | `src/theme` store + hook + tests | jsdom lacks `matchMedia` |
| 2 | 1 | dark token set | route-class specificity |
| 3 | 1 | CSS literals to tokens + contrast e2e | missed literals |
| 4 | 1 | components off Tailwind palette classes | wide file touch |
| 5 | 2 | toggle, header, inline script | header overflow at 320 px |
| 6 | 2 | e2e, design-system doc | e2e environment |

## Open risks & assumptions
- decision-to-verify: toggle only in the start header; users deep in a sub-screen change the theme by going back to start.
- decision-to-verify: iOS `apple-mobile-web-app-status-bar-style` stays `default` (`index.html:12`); in an explicit app theme that differs from the system setting the status-bar text may not match the bar.
- Dograj/Razem inner panels under dark tokens need a contrast check (manual + contrast e2e covers start, dziennik, profil, raport only).

## Success criteria (summary)
Unit tests for theme logic, toggle, inline-script parity; e2e for default, persistence (also offline), no flash, single theme-color meta; contrast smoke in forced dark; build, lint, typecheck green; PR summary carries the design-system UI checklist result with screenshots.
