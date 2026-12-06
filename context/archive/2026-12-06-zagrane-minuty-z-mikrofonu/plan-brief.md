# Played minutes counted from the microphone — Plan Brief
Full plan: `context/changes/zagrane-minuty-z-mikrofonu/plan.md` · slice text and owner's scope answer: `change.md` · roadmap slice F-01 (`context/foundation/roadmap.md`)

Skipped: rs-research (Jev unavailable, dry mode; shape clear from the slice and a direct read of the spike audio code, storage and App), rs-frame (Jev unavailable; the slice states an outcome, no cause or fix to test).

## What & why
PRD v2 measures success in minutes actually played, counted from the microphone (ADR 0003). F-01 builds that counter: detect "instrument heard", count minutes per session, keep them on the phone, show the week. S-01 and S-04 and the F1/T1/T2 tests build on it.

## Starting point
The spike has mic access and a pitchy poller, but its gate is note-strict and it stores frames (`src/spike-nuty/logic/segment.ts:30-37`, `pitchTracker.ts`). Storage is append-only IndexedDB migrations (5 today, `src/storage/migrations.ts`).

## Desired end state
A "Zagrane minuty" card on the home screen: start, live "heard" state, stop, a saved session, this-week and last-week minutes, persistent and offline. Practice log and spike untouched.

## Complexity
MEDIUM — one increment of four phases; new audio-driven logic with guessed thresholds, one additive schema change, live UI on a mic lifecycle that behaves differently on iOS. Each part follows an existing pattern in the repo.

## Key decisions made
| Decision | Choice | Why | Source |
|---|---|---|---|
| Scope | build only F-01, nothing from S-01 | issue owner answered scope question with option 2 | Orchestrator |
| Areas | A1 F-01 only, one area, one increment | single area given; files are one module + migration + App placement | Orchestrator |
| Research / framing | skipped | direct code read sufficient; no stated cause | Auto (Jev unavailable) |
| Heard gate | level >= max(-50 dB, floor + 12 dB) and (clarity >= 0.5 or steady loud 300 ms); onset 300 ms; bridge gaps up to 2 s; constants in one file | strict spike gate (clarity 0.9) undercounts chords; level-only counts speech and noise; PRD v2 line 153 wants every instrument | Consult |
| Speaker backing track / noise | documented limit, left to T1/T2 | no backing track exists in this slice; T1 test D measures false detections | Consult |
| Store shape | one record per session (`id`, `startedAt`, `endedAt`, `day`, `playedMs`, `totalMs`) in a new store `playSessions` with `byDay` index (migration v6) | roadmap says "for each session"; later snapshot and weekly report read sessions; additive so rollback-safe | Auto |
| Rollback | additive migration only; older build opens v6 DB as is | `src/storage/db.ts:75-79`, `migrations.ts` header rule | Auto |
| UI surface | a card on the existing home screen, no instrument chooser | slice must be user-visible and the F1 summary is read by hand off the screen; start screen is S-01 | Auto |
| Display | this week and last week totals only, no goals or streaks | ADR 0002, ADR 0003 (player compared only with themselves) | Auto |
| Mic code reuse | import `openMic`, `createAudioContext`, `MicError` from the spike file unchanged; new light poller (no frame buffer) instead of `createPitchTracker` | spike stays untouched (owner constraint); its tracker stores frames and needs a downbeat | Auto |
| Empty session | not saved; card says no playing was heard | ADR 0003: say it could not recognize instead of guessing | Auto |
| Background | finalize on `visibilitychange` hidden / `pagehide`; best-effort wake lock | iOS suspends mic in background; screen sleep would silently undercount | Auto |
| Increments | one, four phases | owner asked for as few as sensible; fits budget | Orchestrator |

## Scope
In: gate, counter, store + migration v6, listener, card, e2e. Out: backing track, snapshot, start screen, accounts, any network, headphone detection, grading.

## Architecture / Approach
Pure core (`heard.ts`, `counter.ts`) with synthetic-frame tests; store mirroring `practiceTimeStore.ts`; listener wiring mic + analyser + pitchy; card in `src/played-minutes/`, placed in `src/App.tsx`.

## Increments at a glance
| # | Delivers | Depends on | User-visible | Key risk |
|---|---|---|---|---|
| 1 | Played minutes card, counter, storage | — | yes | thresholds are guesses until real recordings |

## Phases at a glance
| Phase | Increment | Delivers | Key risk |
|---|---|---|---|
| 1 | 1 | heard gate + counter | false positives from noise |
| 2 | 1 | migration v6 + session store | week boundaries / local midnight |
| 3 | 1 | listener + card + App placement | iOS mic lifecycle |
| 4 | 1 | Playwright fake-mic check | fake beep is not an instrument |

## Open risks & assumptions
- decision-to-verify: gate constants (floor margin 12 dB, clarity 0.5, onset 300 ms, bridge 2 s) are advisor-backed guesses (confidence MEDIUM); retune with real piano/guitar/wind recordings and room noise (T1/T2).
- A speaker backing track will be counted as playing until S-01/T1 address it (slice Risk).
- Manual criterion 3.4 (real phones) cannot be verified in an autonomous run and stays pending.
- Open Roadmap Question 9 (how F1 collects minutes) is not decided here; the card only makes the weekly totals readable.

## Success criteria (summary)
Unit tests for gate, counter, store, migration, listener and card; `pnpm test`, lint, typecheck, build and the full Playwright suite stay green; existing spike and practice log unchanged.
