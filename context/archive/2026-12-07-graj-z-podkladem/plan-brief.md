# Graj z podkładem — Plan Brief
Full plan: `context/changes/graj-z-podkladem/plan.md` · slice text and owner directions: `change.md` · roadmap slice S-01 (`context/foundation/roadmap.md`) · PRD v2 US-01, FR-001, FR-002, FR-010, US-08

Skipped: rs-research (Jev unavailable, dry mode; the slice and a direct read of App, the F-01 listener, store and e2e specs were enough), rs-frame (Jev unavailable; the slice states an outcome, no cause or fix to test).

## What & why
S-01 is the north star: a player hears a backing track within a dozen or so seconds of opening the app, with no registration (US-01). With S-02 it is the prototype of test F1; if people do not play more with a backing track, nothing else matters (decision point A). Minutes played are counted from the first session (ADR 0003).

## Starting point
The app is the practice log only (`src/main.tsx:35-45`); no routing, no start screen, no audio synthesis. F-01 gives a public mic listener and session store (`src/played-minutes/`). 14 e2e specs open `./` and expect the profile form.

## Desired end state
One start screen with Graj (live), Dograj się and Razem (shown as "wkrótce"), and a link to the unchanged practice log. Graj: pick an instrument, music starts at once, change style, tempo and key live, minutes counted and saved on the phone.

## Complexity
MEDIUM — one increment, four phases. New audio code (pure sequencer plus a thin Web Audio engine), one new screen flow, a routing shell above the existing app and an e2e move of 14 specs; each part follows an existing pattern (pure core and injected deps as in F-01) and nothing changes schema version or dependencies. The unknowns are acoustic and are handed to T1.

## Key decisions made
| Decision | Choice | Why | Source |
|---|---|---|---|
| Increments | one increment, four phases | owner: as few as sensible; fits the budget (rs-core §8) | Issue |
| Research / framing | skipped | Jev unavailable (dry mode); outcome stated, code read directly | Auto |
| Counting minutes in Graj | yes, with the unchanged F-01 listener, started after the backing is audible; backing is soft, continuous, constant gain, never restarted inside a session | advisor: gate absorbs a steady backing only if it is in the floor first and stays within ~12 dB (`heard.ts:69-75, 93-94`); retuning the gate without recordings would redo F-01; skipping would leave S-01's outcome "minutes are counted" unmet | Consult |
| Session record fields | optional `withBacking: true` and `instrument` on `PlaySession`, no migration | advisor: lets T1/F1 separate backing sessions; `validate` checks named fields only (`playSessionStore.ts:55-62`), so additive and rollback-safe; instrument is needed by S-04 | Consult |
| Two entries not yet built | shown disabled with "wkrótce" | PRD: one start screen with three entries; later slices flip them on without moving anything | Auto |
| Practice log reachability | "Dziennik ćwiczeń" link on the start screen; hash route `#dziennik`; `App` unchanged but for an optional `onHome` button | FR-010/US-08 unchanged; hash keeps `./` as start URL (`vite.config.ts:35-36`), reload and Android Back work | Auto |
| Existing e2e specs | `goto('./')` becomes `goto('./#dziennik')` in the 14 log specs | a reload must stay on the log; assertions untouched | Auto |
| Reminder notification | opens `scope + '#dziennik'` | the reminder is about the log (`public/push-sw.js:49`) | Auto |
| Audio source | synthesized in the browser (Web Audio), no files | first sound needs no download and works offline; 12 keys of files would not fit "dozen seconds" or a data-only repertoire swap | Auto |
| Repertoire | "Wlazł kotek na płotek" (public-domain folk melody already in the repo), chords C / G7 C / C / G7 C; styles `ballada`, `pop`, `ska`; all in two data modules | owner: ONE public-domain melody in 2-3 styles, easy to swap; the melody is already in `src/spike-nuty/logic/melodies.ts:49-53` | Issue |
| Instrument in S-01 | chosen, shown and stored; no per-instrument key or tempo default | transposition per instrument is S-02 (ADR 0007); nothing in PRD says what to default | Auto |
| Instrument list | profile's instruments first, then presets, then "Inny instrument" | no typing on the way to first sound; a profile is optional | Auto |
| Audio contexts | two `AudioContext`s, both created and resumed inside the tap; listener gets its own via `createContext` | iOS needs the gesture; the listener closes its context on error (`listener.ts:126`), which would kill a shared one | Auto |
| Live changes | style, tempo, key land on the next bar line; master gain constant | no gaps or level jumps (advisor guard), no clash of chords | Auto |
| Bundle | Graj in the main chunk, not lazy | a lazy chunk adds a fetch before the first sound | Auto |
| Gamification | none; the screen shows this session's minutes only | ADR 0002, ADR 0003 | Auto |

## Scope
In: start screen and hash routing, instrument choice, Graj session screen, pure sequencer, Web Audio engine, minutes counted and saved with two optional fields, `onHome` on `App`, notification target, e2e move and new `graj.spec.ts`, README line. Out: note hints, snapshot, overdub, Together, "play an answer", melody check, gate retuning, per-instrument transposition, more pieces, any server or account.

## Architecture / Approach
Pure `repertoire/` data and `music/` (theory, sequencer) → `audio/` engine (lookahead scheduler, oscillator voices, one constant master gain) → `session.ts` (engine plus the F-01 listener plus the store, one end path) → `GrajScreen`. `src/start/` is a small shell (`StartShell`) between `main.tsx` and `App`.

## Increments at a glance
| # | Delivers | Depends on | User-visible | Key risk |
|---|---|---|---|---|
| 1 | Start screen, Graj with live backing track, minutes counted | — (stacked on F-01's branch by the orchestrator) | yes | first sound on low-end phones; speaker bleed counted as playing |

## Phases at a glance
| Phase | Increment | Delivers | Key risk |
|---|---|---|---|
| 1 | 1 | repertoire data, theory, sequencer, level test | harmony and register choices |
| 2 | 1 | Web Audio engine and voices | timing and gaps on real devices |
| 3 | 1 | session controller, store fields, Graj screen | order of backing and listener; iOS gestures |
| 4 | 1 | start screen, routing, e2e move, first-sound check, README | existing specs moving to the log route |

## Open risks & assumptions
- decision-to-verify: the speaker backing may still be counted as playing, and quiet playing within ~12 dB of the speaker bleed goes uncounted; the margin cannot be tuned without real recordings. Advisor confidence MEDIUM. Evidence to watch: T1 test D false-detection share (2% / 5% line); if high, move to feeding the gate the app's own output level or ask for wired headphones.
- The first-sound bar is proven only on Chromium with a CPU throttle; real low-end phones are Manual (4.7).
- Manual criteria 2.5, 3.5, 4.7, 4.8 need a real phone and stay pending in an autonomous run.
- Opening the microphone after a gesture-started `AudioContext` is expected to work on iOS but is unverified (T1).
- The roadmap unknown (which pieces the owner supplies) does not block: the owner said to use one melody for now.
- `README` and the e2e move touch many files for one-line edits; no behaviour of the practice log changes.

## Success criteria (summary)
Unit tests for repertoire, theory, sequencer (including the backing level discipline), engine, session and screen, routing, `App` and the push worker; `pnpm test`, lint, typecheck, build and the full Playwright suite stay green, including the spike spec; the new `graj.spec.ts` proves the backing is running within 12 s of page load under 4x CPU throttling and that a counted session shows up on the practice-log card.
