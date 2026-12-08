# Dograj się do cudzego nagrania — Plan Brief
Full plan: `context/changes/dograj-sie-do-cudzego-nagrania/plan.md` · slice text and owner directions: `change.md` · roadmap slice S-07 (`context/foundation/roadmap.md`) · PRD v2 FR-004, US-03, ADR 0006, test F3

Skipped: rs-research (Jev p=0.29; the S-06 record plus a direct read of `src/dograj/` and the share helper were enough), rs-frame (Jev p=0.15; the slice states an outcome, with no cause or fix to test).

## What & why
S-07 completes Dograj się. A player loads a track recorded by a friend or a teacher, records their own track over it and listens to the whole (US-03, FR-004). In stage 1 the track is handed over by hand, as a file: no account and no upload (ADR 0006, owner direction). This is the second half of test F3, whose main risk is that groups stop at the hand-over. So S-07 also lets a player share the whole of a take as one audio file, which the next player can load.

## Starting point
S-06 built the take model with `Take.base` reserved for a `track` variant. It also built a recorder and a mixer that take any base `AudioBuffer`, and the v7 take stores. Only the session's count-in, the prepare step, playback and the screen are still tied to the backing (`session.ts:54-58, 134, 246`, `playback.ts:185-186`, `DograjScreen.tsx:174-180, 277, 405-409`). A file-share helper exists for the progress card (`shareCard.ts`).

## Desired end state
After choosing an instrument, the player picks "Do podkładu" (S-06, unchanged) or "Do nagrania". There they:
- load an audio file from the phone ("Wczytaj nagranie");
- pick a loaded recording and record over it, after a short lead;
- listen to the whole;
- keep the recordings and takes across reloads;
- share any take's whole as a WAV through the share sheet, or as a download.

Deleting a recording also removes the takes recorded over it.

## Complexity
MEDIUM. One increment, four phases. The recorder, mixer and end path are reused as they are. The new work is:
- a second base kind behind one seam;
- an additive v8 migration;
- file import with decode checks;
- an offline mixdown with a WAV encoder;
- screen additions.

Codec support for files from messengers and latency on iOS can only be proven on real phones.

## Key decisions made
| Decision | Choice | Why | Source |
|---|---|---|---|
| Areas | one area, A1 S-07 | orchestrator split, settled with Jev | Orchestrator |
| Increments | one increment, four phases | owner: as few as sensible; fits the budget (rs-core §8) | Issue |
| Research / framing | skipped | needs_research no, needs_framing no | Jev (p=0.29 / p=0.15) |
| Import path | in-app file picker ("Wczytaj nagranie", `accept="audio/*"`) behind one `importTrack` entry; no Web Share Target | the only path that works on iOS, Android, browser and installed PWA; a share target is installed-Android only and adds a fetch handler to the generated Workbox SW (`vite.config.ts:54-66`); F3 names a simpler hand-over as the follow-up if hand-over is where groups stop | Consult |
| Export | "Udostępnij" shares the whole of a take as a WAV (Web Share with files, download fallback) | without it no Grajek take can leave the phone, and F3 groups would need a third-party recorder; S-06 deferred export to S-07 (archived plan, "What we're NOT doing"); ADR 0006 needs a by-hand hand-over | Consult |
| Share gesture | two taps: "Udostępnij" prepares the file, "Wyślij plik" shares it | `navigator.share` needs transient activation (`shareCard.ts:36`) and the mixdown is async; iOS drops the activation | Consult |
| Track storage | v8 adds `tracks` (metadata) and `trackAudio` (original file bytes); a track is its own entity, reused by several takes | additive and rollback-safe (`migrations.ts` header); the original bytes are small when compressed; listing never loads audio | Auto |
| Take base | `TrackBase { kind: 'track'; trackId; title }` added to the union | the S-06 seam (`take.ts:21-22`); the title is copied so the list needs no join | Auto |
| Base seam | `prepareBase(base)` → `{ buffer, countInMs }` for both kinds, used by the session, playback and the mixdown | recording, listening and export rebuild the same timeline; recorder and mixer stay unchanged | Auto |
| Lead before a track | `TRACK_LEAD_MS` = 2 s of silence prepended, used as the count-in, with a "Zaraz start…" text | a track has no count-in; the gate takes the first frame as the room (`heard.ts:72`); the too-short rule stays one rule | Auto |
| Import limits | 50 MB, 2 s-5 min; size checked before decoding; typed reasons with plain messages | a 5 min decoded buffer is about 115 MB; a bad file must never break the screen | Auto |
| Track title | the file name without its extension, capped at 60 chars, fallback "Nagranie"; no rename | no settings or extra steps before playing (PRD v2 rule) | Auto |
| Export format | 16-bit mono WAV at 22 050 Hz via an `OfflineAudioContext` mixdown; the lead is skipped for a track base and the count-in kept for a backing | about 4 MB per 90 s, loadable everywhere; free resampling; chained hand-overs do not pile up silence; the count-in gives the next player a cue | Auto |
| Deleting a recording | also deletes the takes recorded over it, with a confirmation that says so | no orphan takes that cannot play; no dead end for a child | Auto |
| Played minutes over a track | same rule, `withBacking: true` | a track plays from the speaker like the backing, so the same bleed applies (`playSessionStore.ts:21`) | Auto |
| Shared share helper | `shareFile` generic, `shareCardImage` delegates to it unchanged | one share path; the card tests guard the refactor | Auto |
| Screen layout | a "Do czego nagrywasz?" radiogroup inside Dograj się; the backing view stays unchanged | no fourth entry or settings screen (PRD v2 rule); the existing e2e stays valid | Auto |
| Judging | none | PRD v2 business rule, ADR 0002 | Issue |

## Scope
In:
- the track model and limits;
- v8 stores and `TrackStore`;
- `importTrack`, `encodeWav`, `prepareBase`, `mixdownTake` and `shareFile`;
- the session and playback on the seam;
- the screen additions and copy;
- unit tests, a new e2e spec and a README line.

Out:
- a Web Share Target or file handlers;
- any server, upload, group or shared library (S-14, S-15);
- several layers, rename, trim, tempo or key of a track, mix balance, latency nudge;
- compressed export.

## Architecture / Approach
1. `track.ts` + `trackStore.ts` + migration v8
2. `importTrack.ts` (size → decode → length → save)
3. `base.ts` (`prepareBase`, `countInMsOf`)
4. the session and playback on `prepareBase`
5. `mixdown.ts` + `wav.ts` + `shareFile`
6. `DograjScreen.tsx`

## Increments at a glance
| # | Delivers | Depends on | User-visible | Key risk |
|---|---|---|---|---|
| 1 | Overdub a friend's or teacher's recording, share the whole | — (stacked on S-06's branch by the orchestrator) | yes | messenger file codecs on iOS; alignment on real phones |

## Phases at a glance
| Phase | Increment | Delivers | Key risk |
|---|---|---|---|
| 1 | 1 | track model, v8 stores, import, WAV encoder | `decodeAudioData` detaching its input |
| 2 | 1 | base seam, session and playback over a track, mixdown, generic share | S-06 tests must stay green through the rename |
| 3 | 1 | screen: base choice, recordings, import, export | share gesture on iOS |
| 4 | 1 | e2e spec with a generated track, README | file input and download timing in Playwright |

Prerequisite: S-06 (base branch `feat/dograj-sie-do-podkladu/1`, built and not merged).

## Open risks & assumptions
- The owner wrote "opens or shares into the app". The plan reads it as a file opened inside the app. The advisor's confidence on that reading is MEDIUM. Sharing from another app straight into Grajek is the F3 follow-up: `importTrack` is the single entry it would call.
- On iOS, a messenger attachment has to be saved to Files before the picker sees it. Ogg/Opus voice notes may not decode on older iOS, so the unreadable message carries a hint. These are manual checks 4.4 and 4.5.
- Alignment over a track uses the same latency compensation as S-06 (manual check 2.6, T1).
- Manual criteria 2.6, 3.4, 4.4 and 4.5 need real phones and stay pending in an autonomous run.

## Success criteria (summary)
- Unit tests pass for:
  - the track store, import, WAV, base seam, session over a track, mixdown and `shareFile`;
  - the migration (v7 → v8, and a v7 build opening a v8 database);
  - the screen;
  - every S-06 and progress-card test, unchanged in intent.
- `pnpm test`, lint, typecheck and build pass, and the full Playwright suite passes with the new `e2e/dograj-track.spec.ts`.
