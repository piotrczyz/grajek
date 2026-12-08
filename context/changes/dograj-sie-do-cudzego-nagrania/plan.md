# Dograj się do cudzego nagrania — Implementation Plan

## Overview
Extends Dograj się (S-06) so a player can overdub onto a track recorded by a friend or a teacher. The track arrives on the phone as an audio file. The player loads it from inside the app, records their own track over it and listens to the whole. A Grajek take can also be shared out as one audio file, so the next player can overdub onto it. Nothing is uploaded: tracks and takes stay in IndexedDB, and the hand-over happens through the phone's own file and share features (roadmap S-07, PRD v2 FR-004, US-03, ADR 0006).

## Current State Analysis
- `TakeBase` is only `BackingBase` (`src/dograj/take.ts:12-22`). The doc comment already reserves `kind: 'track'` for S-07 (`take.ts:5-8, 21`). `pieceOf`, `countInMs` and `baseLengthMs` take a `BackingBase` (`take.ts:43-70`).
- The recorder takes any base `AudioBuffer` (`src/dograj/audio/recorder.ts:104-110`), and so does the mixer (`src/dograj/audio/mixer.ts:426`). Neither needs a change.
- The session is tied to the backing in three places. `TakeDeps.base: BackingBase` and `render` are both backing-specific (`src/dograj/session.ts:54, 58`). The count-in comes from `pieceOf(d.base)` (`session.ts:134`). The prepare step calls `d.render(d.base, { sampleRate })` (`session.ts:246`). The take, the minutes and the end path are base-agnostic (`session.ts:163-222`).
- Playback re-renders the backing from the take's settings (`src/dograj/playback.ts:185-186`), so a track base needs another way to rebuild its buffer.
- The takes store holds the take metadata and the layer PCM (`src/dograj/takeStore.ts`, migration v7 `src/storage/migrations.ts`, last entry). Migrations are additive only, and a rolled-back build opens a newer database without upgrading it (`migrations.ts` header).
- The screen hard-codes the backing in four places (`src/dograj/DograjScreen.tsx`):
  - the base it builds (`:174-180`);
  - the title `TITLE: DEFAULT_PIECE.title` (`:277`);
  - the take summary `findStyle(take.base.styleId)` and `take.base.bpm` (`:405-409`);
  - the count-in text (`:330`, `COUNT_IN` = "Odliczam jeden takt…", `copy.ts`).
- The played-minutes gate takes the first frame as the room (`src/played-minutes/heard.ts:72`). A backing base starts with a count-in bar, but a foreign track has no count-in.
- A share-a-file helper already exists (Web Share with files, `<a download>` fallback, AbortError = cancel). It is specific to the card PNG (`src/progress-card/shareCard.ts:37-52`; name and type fixed at `:40`). `downloadBlob` is generic (`shareCard.ts:16-27`). `navigator.share` needs transient activation (`shareCard.ts:36`).
- Nothing in the app decodes an audio file yet. `OfflineAudioContext` is used only by the backing render (`src/dograj/render.ts:41`).
- The existing e2e (`e2e/dograj.spec.ts:69-140`) counts `listitem`s on the Dograj screen in backing mode. A tracks list must not add list items there.

## Desired End State
- After choosing an instrument, Dograj się asks **"Do czego nagrywasz?"** with two options, **"Do podkładu"** (the default, the S-06 setup unchanged) and **"Do nagrania"**.
- "Do nagrania" shows:
  - the player's loaded recordings, newest first, each with its name and length, selectable, with a delete that asks first;
  - a **"Wczytaj nagranie"** button that opens the phone's file picker for audio files.
- A loaded file is checked, kept on the phone and selected. A file that cannot be read, or is too long or too short, gives a plain message and is not kept.
- With a recording selected, "Nagrywaj" opens the mic and shows a short "Zaraz start…" lead. Then the friend's track plays while the player records. Skończ, or the end of the track, ends the take.
- "Odsłuchaj całość" plays the friend's track and the player's track together, aligned. Saved takes over a recording show its name instead of style and tempo, and play the same way after a reload.
- Every saved take, and the take just recorded, has **"Udostępnij"**. It prepares one audio file of the whole, then shows **"Wyślij plik"**, which opens the phone's share sheet, or downloads the file where sharing files is not supported. The file can be loaded in another Grajek with "Wczytaj nagranie".
- Deleting a loaded recording also deletes the takes recorded over it. The confirmation says so.
- The minutes played during a take over a recording count in the practice log, as with the backing.
- Graj, Dograj się with the backing, the practice log and every existing e2e spec behave as before.

### Key discoveries
- Recorder and mixer are already base-agnostic (`recorder.ts:8`, `mixer.ts:426`). S-07 only has to produce a base buffer and its count-in length for each kind of base.
- The count-in length drives both the too-short rule and the count-in phase (`session.ts:134, 171, 266`). A track base gets a fixed silent lead as its count-in, so the end path keeps one rule and the gate gets a quiet first frame.
- `navigator.share` must run inside the tap (`shareCard.ts:36`), but the mixdown is async. Export is therefore two taps: prepare, then send.

## What we're NOT doing
- Web Share Target, or opening Grajek from another app's share sheet (manifest `share_target`, a service worker fetch handler). It works only for installed Android, and test F3 names it as the follow-up when hand-over is where groups stop.
- Any server, upload, link sharing, shared library or group (S-14, S-15), or account.
- Several layers on one take, or overdubbing onto your own overdub inside the app. Chaining goes through export and import.
- Renaming a loaded recording, trimming it, changing its tempo or key, or showing chords or notes for it.
- A mix balance control, a latency nudge, effects, compressed formats (MP3, Opus, AAC) for export.
- Retuning the played-minutes gate.

## Implementation Approach
**A loaded recording is its own entity.** A player loads a teacher's track once and records several takes over it, so tracks get their own store, apart from takes. Migration v8 adds two stores:
- `tracks`: metadata (`id`, `title`, `importedAt`, `durationMs`, `mimeType`), keyPath `id`, index `byImported`.
- `trackAudio`: the original file bytes as an `ArrayBuffer` under the track id.

Storing the original bytes keeps a compressed file small. Every use decodes them with `decodeAudioData`, which the import already proved works on this phone.

`TakeBase` gains `TrackBase { kind: 'track'; trackId; title }`. The title is copied into the take so the list never needs the track row.

**One seam for the base.** A new `prepareBase(base, ctx-like)` returns `{ buffer, countInMs }` for either kind:
- backing: `renderBacking`, unchanged;
- track: load the bytes, decode them on the given context, and prepend a fixed silent lead (`TRACK_LEAD_MS`), which becomes the count-in.

The session and playback both call `prepareBase`, so recording and listening rebuild the same timeline. A `countInMsOf(base)` helper replaces `pieceOf(base)` in the session.

**Import.** `importTrack(file, deps)` runs four steps:
1. Check the size (cap `MAX_TRACK_BYTES`).
2. Decode with an `OfflineAudioContext` (no gesture needed).
3. Check the length (between `MIN_TRACK_MS` and `MAX_TRACK_MS`).
4. Store the metadata and the bytes in one transaction.

It returns the track or a typed error (`too-big` | `unreadable` | `too-long` | `too-short` | `save-failed`). The title is the file name without its extension, trimmed and length-capped, with a fallback. The function is the one entry point, so a later share-target slice only has to call it.

**Export.** `mixdownTake(take, pcm, deps)` rebuilds the base with `prepareBase` on an `OfflineAudioContext`. The context is mono at `EXPORT_SAMPLE_RATE` (22 050 Hz), so the resampling is free and a 90 s file is about 4 MB. The base plays at 0 and the layer at `-alignMs`, the same offsets as `playMix`. For a track base the mix starts after the silent lead, so chained hand-overs do not pile up silence. A backing base keeps its count-in bar, which gives the next player a cue. A pure `encodeWav` turns the mono samples into a 16-bit PCM WAV `Blob`.

`shareFile(file, deps)` is the generic sibling of `shareCardImage`, with the same outcomes: shared, cancelled, downloaded. `shareCardImage` is rebuilt on it and keeps its behaviour and tests.

The screen prepares the file on "Udostępnij" and calls `shareFile` synchronously from "Wyślij plik", which keeps the share inside the tap on iOS.

**Deleting a track** removes the track, its audio, and every take whose `base.trackId` matches, with their audio, in one transaction across the four stores.

**Rejected alternatives:**
- Storing a track as decoded PCM: it is larger than a compressed original and needs a resample step.
- Copying the track into every take: storage would double.
- Blocking the delete of a track while takes use it: a child would face a dead end.

## Increments
| # | Name | Phases | Depends on | User-visible | Status | PR |
|---|---|---|---|---|---|---|
| 1 | Dograj się: overdub a friend's or teacher's recording, share the whole | 1-4 | — | yes | in-progress | — |

## Critical Implementation Details
- **Gesture (iOS).** "Nagrywaj" over a track keeps the S-06 order: the context and `openMic` come before the first await. The track bytes load and decode after that, inside `prepareBase`. "Wyślij plik" calls `shareFile` with a `File` that was already built. Neither tap awaits anything before its gesture-bound call.
- **Import never blocks the screen.** Decoding a long file takes time, so the button shows a "Wczytuję…" state and is disabled until the import ends. A file input `change` with no file does nothing.
- **Limits** live as constants in one place (`src/dograj/track.ts`): `MAX_TRACK_BYTES` 50 MB, `MAX_TRACK_MS` 5 min, `MIN_TRACK_MS` 2 s, `TRACK_LEAD_MS` 2 s, `EXPORT_SAMPLE_RATE` 22 050.
- **Played minutes.** A take over a track saves its `PlaySession` with `withBacking: true` (a track plays from the speaker, so the same bleed applies) and `instrument`. The rule is unchanged otherwise.
- **Older builds.** A rolled-back S-06 build lists a track take with the fallback style. Its playback fails with the existing "Nie udało się odtworzyć nagrania." message. Nothing is lost, see Migration Notes.

## Phase 1: Track model, track store and import
### Overview
The pure and storage foundation: the track base in the take model, the v8 stores, the import, and the WAV encoder.

### Required changes
#### 1. Take and track model
- **File**: `src/dograj/take.ts`, `src/dograj/track.ts`
- **Goal**: the `track` variant of the base, and the track's own shape and limits.
- **Contract**:
  - `TrackBase { kind: 'track'; trackId: string; title: string }`, and `TakeBase = BackingBase | TrackBase`. The backing helpers keep their `BackingBase` signatures.
  - `track.ts` exports `Track { id, title, importedAt, durationMs, mimeType }`, the limit constants, and `trackTitle(fileName)`: the name without its extension, trimmed, capped at 60 characters, with the fallback "Nagranie".

#### 2. Migration v8 and track store
- **File**: `src/storage/migrations.ts`, `src/dograj/trackStore.ts`
- **Goal**: keep loaded recordings on the phone. Listing them never loads audio.
- **Contract**:
  - Append v8, which creates `tracks` (keyPath `id`, index `byImported` on `importedAt`) and `trackAudio` (out-of-line keys). Additive only.
  - `TrackStore`:
    - `save(track, bytes)` writes both stores in one transaction and rejects on invalid input or any write failure;
    - `list()` returns the newest first;
    - `loadAudio(id)` returns the bytes or null;
    - `remove(id)` deletes the track, its audio, every take with `base.kind === 'track' && base.trackId === id`, and those takes' audio, in one transaction.

#### 3. Import
- **File**: `src/dograj/importTrack.ts`
- **Goal**: turn a picked file into a stored track, or a reason it cannot be used.
- **Contract**:
  - `importTrack(file: Blob & { name?: string }, deps) → Promise<{ ok: true; track } | { ok: false; reason: 'too-big' | 'unreadable' | 'too-long' | 'too-short' | 'save-failed' }>`.
  - The steps run in order: size, decode, length, save.
  - `deps` injects `decode(bytes) → Promise<{ duration }>`, which defaults to an `OfflineAudioContext` `decodeAudioData`, plus the store, `newId` and `now`.
  - The bytes are copied before decoding, because `decodeAudioData` may detach its input.

#### 4. WAV encoder
- **File**: `src/dograj/wav.ts`
- **Goal**: a portable file of the whole.
- **Contract**: `encodeWav(samples: Float32Array, sampleRate) → Blob` (`audio/wav`, 44-byte RIFF header, 16-bit mono, clamped).

### Success criteria
#### Automated
- Unit tests for the track title, the track store and the import pass: `pnpm test src/dograj`
  - track title: extension stripped, cap, fallback;
  - track store: save/list/load/remove, newest first, a failed audio write leaves no metadata row, remove deletes the track's takes and their audio and leaves other takes;
  - import: each failure reason, the order of the checks (no decode when the file is too big), a stored track on success.
- The WAV tests pass: the header fields are correct and the samples round-trip within 1/32767: `pnpm test src/dograj`
- The storage tests show v8 upgrades a v7 database with its takes kept, and a v7 build still opens a v8 database: `pnpm test src/storage`
- `pnpm typecheck && pnpm lint` pass
#### Manual
- none

## Phase 2: Base seam, session, playback and export
### Overview
Make recording and listening work over either kind of base, and build the exported file.

### Required changes
#### 1. Base preparation
- **File**: `src/dograj/base.ts`
- **Goal**: one place that turns a `TakeBase` into a playable buffer and its count-in.
- **Contract**:
  - `prepareBase(base, { ctx, sampleRate, trackStore?, render? }) → Promise<{ buffer: AudioBuffer; countInMs: number }>`.
    - backing: `renderBacking`.
    - track: `trackStore.loadAudio`, then `ctx.decodeAudioData`, then a buffer with `TRACK_LEAD_MS` of silence followed by the track, its channels kept. A missing track rejects.
  - `countInMsOf(base)`: the backing count-in bar, or `TRACK_LEAD_MS`.

#### 2. Session and playback
- **File**: `src/dograj/session.ts`, `src/dograj/playback.ts`
- **Goal**: record and replay over any base, with no change to the end path.
- **Contract**:
  - `TakeDeps.base` becomes `TakeBase`. The `render` dependency is replaced by `prepare: typeof prepareBase`. The count-in comes from `countInMsOf`.
  - A track that cannot be loaded or decoded ends in `prepare-failed`, like a failed render.
  - `playTake` rebuilds the base with `prepareBase`.
  - The S-06 session and playback tests keep passing, adapted only for the renamed dependency.

#### 3. Mixdown
- **File**: `src/dograj/mixdown.ts`
- **Goal**: the whole of a take as samples, for export.
- **Contract**:
  - `mixdownTake(take, pcm, deps) → Promise<{ samples: Float32Array; sampleRate }>`, using an injected offline context factory.
  - It renders at `EXPORT_SAMPLE_RATE`, mono. The base starts at 0 and the layer at `-alignMs/1000` (clipped by a start offset), with the same gains as playback.
  - For a track base the output starts after `TRACK_LEAD_MS`.
  - `exportFileName(take)` returns `grajek-<YYYY-MM-DD>-<instrument or title slug>.wav`.

#### 4. Generic share
- **File**: `src/progress-card/shareCard.ts`, `src/progress-card/index.ts`
- **Goal**: share any file the way the progress card is shared.
- **Contract**: `shareFile(file: File, data: { title?; text? }, deps) → Promise<ShareOutcome>`, with the same rules as today (canShare with files → share, AbortError → `cancelled`, otherwise download). `shareCardImage` delegates to it, and its tests stay green unchanged.

### Success criteria
#### Automated
- Base tests pass: `pnpm test src/dograj`
  - backing delegates to the render;
  - track: the lead of silence comes before the decoded samples, channels are kept, `countInMs` equals the lead, a missing track rejects.
- Session tests pass: `pnpm test src/dograj`
  - over a track base: the phases run in order, too-short uses the lead, and the PlaySession and take are saved with the track base;
  - a decode failure gives `prepare-failed`;
  - every S-06 session case still passes.
- Mixdown tests pass: the layer starts at `-alignMs`, the output is mono at 22 050 Hz, the lead is skipped for a track and the count-in kept for a backing, the file name is as specified: `pnpm test src/dograj`
- Share tests pass: `shareFile` shares, cancels and downloads as specified, and the existing `shareCardImage` tests pass unchanged: `pnpm test src/progress-card`
- `pnpm typecheck && pnpm lint` pass
#### Manual
- On a real Android phone and on an iPhone, a take recorded through the speaker over a loaded recording sounds in time on playback (T1).

## Phase 3: Dograj screen: recordings, import, export
### Overview
What the player sees: the base choice, loaded recordings, import, recording over a recording, and sharing the whole.

### Required changes
#### 1. Copy
- **File**: `src/dograj/copy.ts`
- **Goal**: the new Polish texts in one place.
- **Contract**:
  - Choice and list: "Do czego nagrywasz?", "Do podkładu", "Do nagrania", "Wczytaj nagranie", "Wczytuję…", "Nagrania od innych", "Nie masz jeszcze wczytanych nagrań. Poproś kolegę lub nauczyciela o plik z nagraniem.".
  - Track recording: "Zaraz start…", and a delete confirmation that names the takes being removed.
  - Import errors (too big, unreadable, too long, too short, save failed): plain sentences with no technical terms. The unreadable message suggests saving the file to the phone first.
  - Sharing: "Udostępnij", "Przygotowuję plik…", "Wyślij plik", and a failure text.
  - `trackTakeSummary(date, title, instrument)`.

#### 2. Screen
- **File**: `src/dograj/DograjScreen.tsx`
- **Goal**: choose the base, manage loaded recordings, record over one, and share the whole.
- **Contract**:
  - New props: an injectable `trackStore`, `importTrack`, `mixdown` and `share`, next to the S-06 ones.
  - Right after the instrument, a radiogroup sets the base kind. The default is "Do podkładu", and its view is the S-06 view unchanged: no tracks list and no extra list items.
  - "Do nagrania" shows the tracks as a radiogroup, newest first, with the title, the length, and delete with confirmation. It also shows a "Wczytaj nagranie" control: a labelled button backed by a hidden `<input type="file" accept="audio/*">`.
    - A successful import selects the new track.
    - A failed import shows its message in a `role="alert"`.
    - "Nagrywaj" is disabled until a track is selected.
  - The title shows the piece for a backing base and the track title for a track base. The count-in text is "Zaraz start…" for a track base.
  - Takes over a track show `trackTakeSummary`. The takes list stays as in S-06 for every kind.
  - "Udostępnij" (on the finished take and on each saved take) runs the mixdown, shows "Przygotowuję plik…", then shows "Wyślij plik", which calls `share` with a `File` built before the tap. A failure shows the failure text.
  - The base choice and the track selection are locked while recording, like the steppers.
  - Nothing on the screen judges or scores the playing.

### Success criteria
#### Automated
- Screen tests pass: `pnpm test src/dograj`
  - the backing view is unchanged by default;
  - switching to "Do nagrania" shows the empty-list text and "Wczytaj nagranie";
  - an import adds and selects the track, and each import error shows its message;
  - "Nagrywaj" is disabled without a selected track and starts a take with the track base;
  - a track take shows its title in the list;
  - deleting a track asks first and removes it;
  - "Udostępnij" → "Wyślij plik" calls `share` with a `.wav` file, and a share failure shows the message.
- Every S-06 screen test still passes: `pnpm test src/dograj`
- `pnpm typecheck && pnpm lint` pass
#### Manual
- On a phone, the base choice and the recordings list are readable at arm's length and easy to tap while holding an instrument.

## Phase 4: End-to-end checks and README
### Overview
Prove import, recording over a track, playback, persistence and export in a real browser.

### Required changes
#### 1. E2E
- **File**: `e2e/dograj-track.spec.ts`
- **Goal**: the S-07 flow with the fake-mic WAV, the same technique as `e2e/dograj.spec.ts`.
- **Contract**: a generated WAV track (about 20 s) is set on the file input with `setInputFiles`. The spec then covers, in order:
  - the start screen → Dograj się → instrument → "Do nagrania" → "Wczytaj nagranie";
  - the track is listed and selected;
  - Nagrywaj → the timer moves → Skończ → "Nagranie zapisane na tym telefonie.";
  - "Odsłuchaj całość" runs an AudioContext;
  - after a reload the track and the take (with the track title) are still listed;
  - "Udostępnij" → "Wyślij plik" produces a download whose name ends in `.wav` (Chromium without file sharing takes the download path);
  - an unreadable file (e.g. a text file renamed `.mp3`) shows the unreadable message;
  - deleting the track asks first and removes its take.

  `e2e/dograj.spec.ts` stays unchanged.

#### 2. README
- **File**: `README.md`
- **Goal**: mention overdubbing onto a friend's or teacher's recording and sharing the whole, in the Dograj się line (`README.md:13`).
- **Contract**: one or two sentences, including that files are handed over by hand and nothing is uploaded.

### Success criteria
#### Automated
- The whole unit suite passes: `pnpm test`
- `pnpm lint && pnpm typecheck && pnpm build` pass
- The full Playwright suite passes, including the new `e2e/dograj-track.spec.ts` and the unchanged `e2e/dograj.spec.ts`: `pnpm test:e2e`
#### Manual
- On an iPhone and on an Android phone (installed PWA): receive an audio file from a messenger, load it with "Wczytaj nagranie", record over it, listen to the whole, then share the whole to another phone and load it there.
- A voice message (Ogg/Opus) from a messenger either loads or shows the unreadable message with the hint, never a broken screen.

## Testing Strategy
- Vitest/jsdom unit tests, with injected fakes for decoding, offline contexts, the clock and sharing. The existing `src/dograj/audio/fakeAudio.ts` gains `decodeAudioData` and offline rendering for these tests. Store and migration tests use `fake-indexeddb`, as in S-06.
- Playwright (`mobile-chromium`) runs the import, record, listen, reload and export flow, with the fake microphone and a generated WAV as the friend's track.
- Real-device checks stay Manual: latency alignment, codec support for files from messengers, and the iOS share sheet. They feed tests T1 and F3.

## Performance Notes
- Decoding a 5 min compressed file creates a large `AudioBuffer`: about 115 MB stereo at 48 kHz. That is why the length cap exists and the size is checked before decoding. Import keeps only the bytes, and the decoded buffer is dropped.
- The export mixdown renders at 22 050 Hz mono, which takes a few seconds for 90 s, behind "Przygotowuję plik…". A 90 s file is about 4 MB.

## Migration Notes
- v8 only adds two object stores (`tracks`, `trackAudio`). No existing store, index or row changes.
- Rollback: an older build opens the v8 database at its current version without upgrading and ignores the new stores (`src/storage/db.ts` VersionError path, `migrations.ts` header).
- Takes recorded over a track stay in `takes` with `base.kind === 'track'`. An S-06 build shows them with a fallback label, and their playback fails with its existing message. No row is lost, and they play again once the newer build returns.

## References
- Roadmap slice S-07 (`context/foundation/roadmap.md`, `### S-07`). PRD v2 FR-004 and US-03 (`context/prd/prd-v2.md:86-92, 162`). ADR 0006 (`context/discovery/decisions/0006-playing-together-not-live-over-internet.md`). Test F3 (`context/discovery/tests/F3-overdub.md`).
- S-06 record: `context/archive/2026-12-08-dograj-sie-do-podkladu/` (take model, recorder, mixer, v7 stores, gesture rules).
- Key files: `src/dograj/take.ts`, `src/dograj/session.ts`, `src/dograj/playback.ts`, `src/dograj/render.ts`, `src/dograj/takeStore.ts`, `src/dograj/DograjScreen.tsx`, `src/dograj/audio/mixer.ts`, `src/progress-card/shareCard.ts`, `src/storage/migrations.ts`, `e2e/dograj.spec.ts`.

## Progress

### Phase 1: Track model, track store and import
#### Automated
- [x] 1.1 Unit tests for the track title, the track store and the import pass: `pnpm test src/dograj` — 109d91e
- [x] 1.2 The WAV tests pass: the header fields are correct and the samples round-trip within 1/32767: `pnpm test src/dograj` — 109d91e
- [x] 1.3 The storage tests show v8 upgrades a v7 database with its takes kept, and a v7 build still opens a v8 database: `pnpm test src/storage` — 109d91e
- [x] 1.4 `pnpm typecheck && pnpm lint` pass — 109d91e
#### Manual

### Phase 2: Base seam, session, playback and export
#### Automated
- [x] 2.1 Base tests pass: `pnpm test src/dograj` — 355117a
- [x] 2.2 Session tests pass: `pnpm test src/dograj` — 355117a
- [x] 2.3 Mixdown tests pass: the layer starts at `-alignMs`, the output is mono at 22 050 Hz, the lead is skipped for a track and the count-in kept for a backing, the file name is as specified: `pnpm test src/dograj` — 355117a
- [x] 2.4 Share tests pass: `shareFile` shares, cancels and downloads as specified, and the existing `shareCardImage` tests pass unchanged: `pnpm test src/progress-card` — 355117a
- [x] 2.5 `pnpm typecheck && pnpm lint` pass — 355117a
#### Manual
- [ ] 2.6 On a real Android phone and on an iPhone, a take recorded through the speaker over a loaded recording sounds in time on playback (T1).

### Phase 3: Dograj screen: recordings, import, export
#### Automated
- [x] 3.1 Screen tests pass: `pnpm test src/dograj` — 9d41499
- [x] 3.2 Every S-06 screen test still passes: `pnpm test src/dograj` — 9d41499
- [x] 3.3 `pnpm typecheck && pnpm lint` pass — 9d41499
#### Manual
- [ ] 3.4 On a phone, the base choice and the recordings list are readable at arm's length and easy to tap while holding an instrument.

### Phase 4: End-to-end checks and README
#### Automated
- [x] 4.1 The whole unit suite passes: `pnpm test` — 864a3c1
- [x] 4.2 `pnpm lint && pnpm typecheck && pnpm build` pass — 864a3c1
- [x] 4.3 The full Playwright suite passes, including the new `e2e/dograj-track.spec.ts` and the unchanged `e2e/dograj.spec.ts`: `pnpm test:e2e` — 864a3c1
#### Manual
- [ ] 4.4 On an iPhone and on an Android phone (installed PWA): receive an audio file from a messenger, load it with "Wczytaj nagranie", record over it, listen to the whole, then share the whole to another phone and load it there.
- [ ] 4.5 A voice message (Ogg/Opus) from a messenger either loads or shows the unreadable message with the hint, never a broken screen.
