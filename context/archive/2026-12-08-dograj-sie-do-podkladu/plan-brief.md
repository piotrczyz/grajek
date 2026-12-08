# Dograj się do podkładu — Plan Brief
Full plan: `context/changes/dograj-sie-do-podkladu/plan.md` · slice text and owner directions: `change.md` · roadmap slice S-06 (`context/foundation/roadmap.md`) · PRD v2 FR-004, US-03, ADR 0006

Skipped: rs-research (Jev p=0.21; the slice plus a direct read of the Graj audio stack, F-01 counter and storage were enough), rs-frame (Jev p=0.16; the slice states an outcome, there is no cause or fix to test).

## What & why
S-06 turns on the second start-screen entry. A player records their own track while the backing plays and listens to the whole, for any instrument, and the take stays on the phone (US-03, FR-004). It is the solo half of test F3, and S-07 (overdubbing a friend's or teacher's track) stacks on it.

## Starting point
The Dograj się entry exists but is disabled with "wkrótce" (`src/start/entries.ts:14`). Graj (S-01) synthesizes the backing from a deterministic sequencer with oscillator voices. F-01 counts played minutes from the microphone with a pure frame counter. Nothing in the app records audio yet, and IndexedDB is at schema v6.

## Desired end state
Dograj się opens a screen where the player:
- picks an instrument and sets style, tempo and key;
- taps Nagrywaj, hears a one-bar count-in and records over the backing;
- stops any time, or recording stops by itself at the end;
- listens to the whole, aligned;
- keeps takes on the phone (list, play, delete) across reloads.

The minutes of a take count in the practice log.

## Complexity
HIGH. One increment, four phases. It is the first audio capture in the app: an AudioWorklet, offline rendering and a mixer, plus a schema migration and a new screen flow. The work follows existing patterns (pure core, injected Web Audio dependencies, additive migrations), but alignment and speaker bleed can only be proven on real phones.

## Key decisions made
| Decision | Choice | Why | Source |
|---|---|---|---|
| Areas | one area, A1 S-06 | orchestrator split, settled with Jev | Orchestrator |
| Increments | one increment, four phases | owner: as few as sensible; fits the budget (rs-core §8) | Issue |
| Research / framing | skipped | needs_research no, needs_framing no | Jev (p=0.21 / p=0.16) |
| Base track | the backing is pre-rendered offline (`OfflineAudioContext`, same sequencer and voices) into an `AudioBuffer` and played on the recording context | one buffer on one clock gives an exact offset; the live engine's lag-skip (`engine.ts:21-22`) could make a re-render differ; S-07 only swaps the buffer | Consult |
| Capture | AudioWorklet raw PCM on the same context (plain JS in `public/`, precached by `vite.config.ts:55`) | MediaRecorder's start offset and codec vary by platform; ScriptProcessor is deprecated | Consult |
| Alignment | per-layer `alignMs` = output latency (`outputLatency`, else `baseLatency`) + mic input latency, with a fallback constant; stored per take; no manual nudge | iOS reports neither value, so the fallback decides alignment there; storing it allows a later correction | Consult |
| Storage | migration v7 adds `takes` (metadata) and `takeAudio` (16-bit mono PCM `ArrayBuffer`), written in one transaction; the backing is re-rendered from settings, never stored | additive and rollback-safe (`migrations.ts:11-13`); `ArrayBuffer` avoids WebKit Blob-in-IDB bugs; listing never loads audio | Consult |
| Played minutes | the F-01 counter runs offline over the recorded PCM from sample 0 (the count-in bleed is the room floor) and saves a `PlaySession` with `withBacking` and `instrument`; no live indicator while recording | `openMic` always opens a new stream (`mic.ts:50`), and a second stream can mute the first on iOS; the counter is pure over frames | Consult |
| Model for S-07 | `Take.base` is a tagged union (`backing` now, `track` in S-07); recorder and mixer take any base `AudioBuffer` and N layers | owner: S-07 must reuse the model | Issue |
| Settings during a take | style, tempo and key are locked once Nagrywaj is tapped | the base is rendered from them; Graj stays the place for live changes | Auto |
| Take length | one-bar count-in + whole passes covering at least 90 s; Stop any time; auto-stop at the end | a definite base to render; one pass is only about 9-12 s (`pieces.ts`, `styles.ts`) | Auto |
| Mic mode and bleed | `openMic` unchanged (no echo cancellation or AGC); one tip line that wired headphones record only the instrument; no setting | NFR: Bluetooth unsupported, no settings before playing; AEC distorts music | Auto |
| Saving | automatic after each take; delete with inline confirmation; list newest first | "kept on the phone" with no extra step; a child cannot lose a take by mistake | Auto |
| Save failure / quota | the take stays in memory for listening, with a plain message; the minutes are saved independently | no lost minutes; nothing else breaks | Auto |
| Mic refused | no recording; reason in the F-01 words | same as Graj (`src/graj/copy.ts`) | Auto |
| Shared UI | `Stepper` moves out of `GrajScreen.tsx:52-87` unchanged; instrument order reuses `orderInstruments` | one control for both screens; Graj tests guard the move | Auto |
| Bundle | Dograj in the main chunk, like Graj | consistent with S-01; the precache covers it offline | Auto |
| Judging | none: no score, no comparison | PRD v2 business rule, ADR 0002 | Issue |

## Scope
In:
- the route and entry;
- the `src/dograj/` module: take model, PCM codec, offline render, recorder worklet and controller, mixer, take store, session, screen and copy;
- migration v7 and `countPlayedMs` in played-minutes;
- the `Stepper` extraction, unit tests, a new e2e spec, the Graj e2e and shell test updates, a README line.

Out:
- someone else's track, import and export (S-07);
- several own layers, mix balance, latency nudge, trimming, effects;
- live setting changes during a take, a live heard indicator, gate retuning, compression;
- any server.

## Architecture / Approach
1. `take.ts` and `pcm.ts` (pure)
2. `render.ts` (offline backing → base buffer)
3. `audio/recorder.ts` + `public/recorder-worklet.js` (base + mic on one clock → layer + `alignMs`)
4. `audio/mixer.ts` (base + layers)
5. `takeStore.ts` (v7 stores)
6. `session.ts` (one end path: stop capture, count minutes, save)
7. `DograjScreen.tsx`

`src/start/` routes `#dograj`.

## Increments at a glance
| # | Delivers | Depends on | User-visible | Key risk |
|---|---|---|---|---|
| 1 | Dograj się: record to the backing, listen to the whole, takes kept on the phone | — (stacked on S-01's branch by the orchestrator) | yes | alignment and speaker bleed on real phones |

## Phases at a glance
| Phase | Increment | Delivers | Key risk |
|---|---|---|---|
| 1 | 1 | take model, PCM codec, offline render, v7 stores, offline minutes count | render time on low-end phones |
| 2 | 1 | recorder worklet and controller, mixer, fakes | worklet pulled on Safari; latency values missing on iOS |
| 3 | 1 | `Stepper` extraction, session controller, Dograj screen | end-path ordering; iOS gesture |
| 4 | 1 | start entry, routing, e2e spec, README | fake-mic e2e timing |

Prerequisite: S-01 (on the base branch `feat/graj-z-podkladem/1`, built and not merged).

## Open risks & assumptions
- Advisor confidence is MEDIUM. Latency alignment on iOS rests on a fallback constant, because Safari reports neither latency. If it sounds late, a later slice can estimate `alignMs` by cross-correlating the count-in bleed. Stored per take, so it is correctable.
- Speaker bleed: the backing pad can pass the gate's steady test and inflate minutes. Graj has the same exposure (S-01 decision-to-verify, T1).
- Offline render plus the minutes pass after the tap are assumed to take under a few seconds on a low-end phone. If not, render per pass and loop.
- iOS evicts the data of non-installed sites after about 7 days. Persistence is already requested at startup.
- Manual criteria 2.5, 3.5, 4.5 and 4.6 need real phones and stay pending in an autonomous run.

## Success criteria (summary)
- Unit tests for the model, codec, render, store and migration (v6 → v7 and rollback open), offline minutes count, recorder, mixer, session, screen, routing and the unchanged Graj screen.
- The worklet ships in the precache.
- `pnpm test`, lint, typecheck, build and the full Playwright suite stay green.
- The new `e2e/dograj.spec.ts` covers record → listen → reload → delete, and minutes on the practice log with the fake mic.
