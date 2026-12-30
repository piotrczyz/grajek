# Grajek

Grajek is a mobile-first progressive web app (PWA) for music-school students
aged 7-13: a practice log that installs to the phone's home screen (Android and
iOS) and works without internet. All practice data stays on the device; the
only server part is an anonymous registry for push notifications (see
[Notifications backend](#notifications-backend)).

This repository currently holds the app skeleton: a Polish start screen
(`src/start/`: Graj, Dograj się and Razem, plus a link
to the practice log), Graj (`src/graj/`: a backing track the app generates from chords
with Web Audio, no files and no network, with style, tempo and key controls and the
microphone minutes counter running alongside), Dograj się (`src/dograj/`: pick an instrument and
the backing settings, record your own track over the backing with a one-bar count-in, and
listen to the whole; takes are stored only on the phone, in IndexedDB, and their minutes count
like Graj minutes; you can also overdub onto a friend's or teacher's recording: load an audio
file from the phone, record over it, and share the whole as one WAV file, handed over by
hand with nothing uploaded), Razem (`src/together/`, see
[Together](#together-razem)), the practice log behind `#dziennik`, the
on-device storage contract (`src/storage/`), the offline-capable static build and
anonymous push registration with a test notification (`src/push/`, `functions/`).

The Graj repertoire is plain data: the starter piece (chords by scale degree) is in
`src/graj/repertoire/pieces.ts` and the styles (per-voice step patterns) in
`src/graj/repertoire/styles.ts`; swapping or adding a piece or style edits only those two files.
The note hints shown while playing are data too, in `src/graj/hints/`: the transposition table
(`transpositions.ts`: one line per instrument with its semitone shift) and one scale per chord
quality (`scales.ts`); to add an instrument, add a line to the table.
The "play an answer" game builds its phrases from the same scales: the phrase rhythms are data in
`src/graj/answer/rhythms.ts` and the phrase notes come from the hint scales.

After a Graj session the player gets a snapshot computed by rules on the phone
(`src/snapshot/`): minutes, tempo, notes and scale for one-note instruments, what changed
since last time and one suggestion, stored as numbers in the session record; when the note
recognition is not sure enough it says so. Its thresholds are guesses in
`src/snapshot/recognition.ts` until test T2.

The start screen also shows a weekly report (`src/weekly-report/`), built by rules from the
stored sessions of the Monday-to-Sunday week before and set against the week before that:
minutes and days, tempo, instruments, notes, what changed and one suggestion; after a week
without playing, one neutral sentence. Nothing is stored for it and nothing leaves the phone.

## Sheet music from a photo (not in the app yet)

The phone sends a photo of printed sheet music to the function `api` (`/api/nuty/{id}`); it waits
in Storage until `readSheetMusic` has it read by the private server in
[`services/nuty/`](services/nuty/README.md), which returns MusicXML. The photo is then deleted.
Clients have no direct access to Storage or Firestore. Not deployed, and the app does not call it
yet ([ADR 0008](context/discovery/decisions/0008-sheet-music-photo-read-on-own-server.md)).

## UI design system

Every UI change follows [Grajek — Plakat, który gra](context/foundation/design-system.md).
The guide describes the shared styles, React examples, and checks for UI pull requests.

## Together (Razem)

Several players in one room play to the same backing track on their own phones: the
same tempo, chords and bar. One player picks style, tempo and key and gets a
4-character room code (and a link `#razem/<code>`); the others type the code or open
the link. Phones find each other without any server: the code only carries the
settings, and the music is a pure function of those settings and the shared wall clock
(the bar grid is anchored to Unix time), so every phone enters on the same bar line.
Together uses no microphone, makes no network request and saves nothing. How close real
phones stay is the open question of test F4
(`context/discovery/tests/F4-together-in-one-room.md`).

## Prerequisites

- Node.js 22.12 or newer (`.nvmrc` pins 24)
- pnpm (the version is pinned in `package.json` `packageManager`; `corepack enable` picks it up)

## Commands

| Task | Command |
|---|---|
| Install | `pnpm install --frozen-lockfile` |
| Dev server | `pnpm dev` |
| Build (static output in `dist/`) | `pnpm build` |
| Preview the production build | `pnpm preview` |
| Unit tests (Vitest) | `pnpm test` |
| E2E tests (Playwright, mobile Chromium) | `pnpm test:e2e` |
| Lint / typecheck | `pnpm lint && pnpm typecheck` |
| Regenerate icons from `public/icon.svg` | `pnpm generate-pwa-assets` |

The first `pnpm test:e2e` on a machine needs the browser:
`pnpm exec playwright install chromium`. E2E runs against `pnpm build && pnpm preview`
on port 4173, because the service worker exists only in the production build.

## Publishing

The app is a static site plus one small Cloud Function for notifications (see
[Notifications backend](#notifications-backend) for its go-live steps). It is
published on **Firebase Hosting** at https://grajek.web.app (Hosting site `grajek`
in project `grajek-app`).

The old address https://grajek-app.web.app (the project's default site `grajek-app`)
only redirects (301) to the same path on https://grajek.web.app, so old links keep
working. Its one file, `hosting/legacy/sw.js`, replaces the service worker an
earlier visit installed there: it clears that origin's caches, unregisters itself and
sends open windows to the new address. An app added to the home screen from the old
address, and push reminders turned on there, are tied to the old origin: add the app
again from https://grajek.web.app and turn reminders on again.

Publishing the app happens only in GitHub Actions (`.github/workflows/ci.yml`); there is
no local deploy. Both deploys run only after all checks (lint, typecheck, unit
tests, build, e2e) pass, and they publish the exact `dist/` those checks built:

- **Pull requests** from a branch of this repository get a Firebase preview
  channel on site `grajek`. The link is posted as a comment on the PR and updated on later
  pushes; a preview channel expires after 7 days. PRs from forks run the checks
  but get no preview.
- **Every push to `main`** (a merge) deploys the live site and the redirect on
  the old address.

`.firebaserc` selects the `grajek-app` project, and `firebase.json` serves `dist/`
on site `grajek` with an SPA rewrite to `index.html` and the cache headers listed
below, and `hosting/legacy/` with the redirect on site `grajek-app`. CI also
runs the notification backend tests on the emulators; it does not deploy the
Cloud Functions; the **Deploy backend** workflow, started by hand, does (see
[Notifications backend](#notifications-backend)).

After the first online visit the service worker precaches the whole app; a new
version is fetched in the background and takes over on the next launch.

### One-time setup

The deploy jobs need the repository secret `FIREBASE_SERVICE_ACCOUNT_GRAJEK_APP`
(the JSON key of a service account that may deploy to Hosting). Create it in one
of two ways:

**(a) With the Firebase CLI.** Run `npx firebase-tools init hosting:github` in
this repository, pick project `grajek-app` and enter the repository
`piotrczyz/grajek`. It creates the service account and stores its key as the
secret `FIREBASE_SERVICE_ACCOUNT_GRAJEK_APP`. Answer "no" when it asks to set up
a build script or to deploy on merge/PR, or delete the generated
`.github/workflows/firebase-hosting-*.yml` files before committing: `ci.yml`
already deploys, and those workflows would deploy a second time without the
checks.

**(b) By hand.**

1. In the Google Cloud console, open project `grajek-app`, go to **IAM & Admin >
   Service Accounts** and create a service account with the role
   **Firebase Hosting Admin**.
2. On that account, open **Keys > Add key > Create new key**, choose JSON and
   download it as `key.json`.
3. Store it as the secret:
   `gh secret set FIREBASE_SERVICE_ACCOUNT_GRAJEK_APP -R piotrczyz/grajek < key.json`
   (or paste it under **Settings > Secrets and variables > Actions** on GitHub).
4. Delete the local `key.json`.

### Other static hosts

The build is host-agnostic, so `dist/` also works on any other static host:

1. Upload the contents of `dist/`. It works at the domain root or under any
   sub-path (for example `https://example.org/grajek/`): asset URLs, `start_url`
   and `scope` are relative.
2. Serve it over **HTTPS**. Service workers, offline use and installation only
   work on HTTPS (or `localhost`).
3. Set cache headers (the same rules `firebase.json` applies):
   - **No caching** (`Cache-Control: no-cache`) for `index.html`, `sw.js`, `push-sw.js`,
     `registerSW.js` (if present), `workbox-*.js` and `manifest.webmanifest`, so
     students receive updates.
   - **Long caching** (`Cache-Control: public, max-age=31536000, immutable`) for
     `assets/`, whose file names carry a content hash.
4. Serve `manifest.webmanifest` as `application/manifest+json` (most hosts do).

## Project layout

- `src/App.tsx` - welcome screen
- `src/storage/` - IndexedDB contract: `openDb()`, ordered `migrations`,
  `requestPersistentStorage()`. Change the schema only by appending a migration.
- `public/` - icon source (`icon.svg`) and generated PNG icons
- `src/push/` - notifications: anonymous device id, subscribe/unsubscribe, test
  notification, the "Powiadomienia" panel
- `public/push-sw.js` - push and notification-tap handlers, imported by the generated service worker
- `functions/` - the notification backend (Cloud Function + Firestore), its own pnpm package
- `e2e/` - Playwright tests (offline reload, installability, notifications panel)

## Notifications backend

Architecture in three lines:

1. The phone creates a random device id (IndexedDB) and a standard Web Push subscription (VAPID); no name, no account, no Firebase SDK in the app.
2. It sends only those to the Cloud Function `api` (region `europe-central2`, same-origin through the Hosting rewrite `/api/**`), which keeps them in Firestore `devices/{deviceId}`; Firestore rules deny every client access.
3. The function sends pushes with `web-push`; the service worker shows them and opens Grajek on tap.

Endpoints: `PUT /api/devices/{id}` (register, idempotent), `DELETE /api/devices/{id}`,
`POST /api/devices/{id}/test` (one test notification, at most once a minute).

### Run it locally

Prerequisites: everything above, plus a **JDK 21** for the Firestore emulator
(`java -version`). The Functions and Hosting emulators do not need Java.

| Task | Command |
|---|---|
| Install the backend | `pnpm --dir functions install --frozen-lockfile` |
| Build / typecheck | `pnpm --dir functions build`, `pnpm --dir functions typecheck` |
| Unit tests (no emulator, no Java) | `pnpm --dir functions test` |
| Emulator tests (Functions + Firestore + Storage) | `pnpm --dir functions test:emulators` |
| Start the emulators (Functions, Firestore, Storage, Hosting) | `pnpm --dir functions emulators` |

Every emulator script uses the offline demo project `demo-grajek`, which can never
reach real cloud resources. On the emulator the function records pushes instead of
sending them (`PUSH_SENDER=log` in `functions/.env.demo-grajek`), and
`functions/.secret.local` is created from `functions/.secret.local.example` when missing
(an existing one keeps its values and only gets the example's keys it lacks).
With the emulators running, `pnpm dev` proxies `/api` to the Functions emulator;
the Hosting emulator (port 5000) serves the last `pnpm build`.

### VAPID keys

Generate one key pair: `pnpm --dir functions exec web-push generate-vapid-keys`.

- Public key: `VITE_VAPID_PUBLIC_KEY` in `.env.local` (see `.env.example`); it is built into the app. Without it the notifications panel is hidden.
- Private key: `VAPID_PRIVATE_KEY=...` in `functions/.secret.local` (gitignored) for real sends from the emulator; in Firebase it is a secret (below). Never commit it.

### Go live (manual steps for the project owner)

The usual way is `scripts/setup-backend-deploy.sh` once in Cloud Shell and then the
**Deploy backend** workflow (see [services/nuty](services/nuty/README.md#uruchomienie)). By hand:

1. Link billing (the **Blaze** plan) on `grajek-app`; Cloud Functions require it.
2. Create the Firestore database in `europe-central2`.
3. `npx firebase-tools functions:secrets:set VAPID_PRIVATE_KEY` (paste the private key).
4. Put the public key and a contact in `functions/.env.grajek-app`:
   `VAPID_PUBLIC_KEY=...` and `VAPID_SUBJECT=mailto:you@example.com` (or answer the prompt on the first deploy).
5. Build the app with the public key: `VITE_VAPID_PUBLIC_KEY=... pnpm build`.
6. `npx firebase-tools deploy --only functions,firestore,storage,hosting` (`hosting` covers both sites, the app and the redirect).
7. Check on a real Android phone (Chrome, app installed) and an iPhone with iOS 16.4+
   (app added to the home screen): "Włącz przypomnienia", then "Wyślij próbne
   powiadomienie" with the app closed; tapping the notification opens Grajek.

**iOS:** Web Push works only on iOS/iPadOS 16.4 or newer, and only in the app added
to the home screen. In Safari the panel shows a hint to add Grajek to the home screen.

**Before publication:** the app stores an anonymous device id and push subscription
on a server. Publishing waits for the answer on GDPR (RODO) and parental consent.

## Spike telemetry

The hidden "Zagraj i sprawdź" screen (`?spike=nuty`) sends one anonymous record per
finished attempt to the same `api` function, so the owner can tell a child's mistakes
from recognition mistakes across devices.

Endpoint (JSON, `Cache-Control: no-store`):

- `PUT /api/spike-nuty/attempts/{attemptId}` - the attempt record (at most 256 KiB);
  `attemptId` is a client-generated UUID v4, so a retry of a stored attempt answers
  204 and changes nothing. Any other `/api/spike-nuty/...` path answers `404`.
- Each device may store 60 attempts per hour (retries of a stored attempt are not
  counted); then `429` with `Retry-After`.

There is no manual "Czy ocena się zgadza?" answer: the accuracy of the recognition is
estimated automatically (below).

**Record contract** (`v: 1`, `functions/src/spike-nuty/types.ts`, validated in
`validation.ts`; any violation answers `400 invalid_attempt`):

- `deviceId`, `clientTs`, `app.build`, `device` (`userAgent`, `standalone`, optional
  `platform`, `mobile`), `settings` (melody, instrument, tempo, preparation, toggles),
  `result` (`scorePercent`, `pitchPercent`, `counts`), `timing` (latency figures),
  `ended` (`complete` | `stopped`).
- `notes[]` (at most 400): the note-by-note list (`refIndex`, `playedIndex`, expected
  and played pitch, `centsDiff`, `offsetMs`, `status`, `octaveOff`, `twelfthOff`).
- `events[]` (at most 200): the raw detected events (pitch, timing, clarity, level,
  frames, octave/twelfth suspect frames).
- Optional raw signals for the heuristic, absent in older records: note
  `windowLevelDb` (number -200..20 or null, the input level during the note's window),
  event `pitchSpreadCents` (0..2400, the pitch spread within the event), attempt
  `signal` (`frames`, `voicedFrames` <= `frames`, `medianClarity` 0..1 or null).
- Optional `estimate`, computed on the device by
  `functions/src/spike-nuty/recognition-estimate.ts`: `heuristicVersion`
  (`HEURISTIC_VERSION`, currently `1`), `estimatedAccuracy` (0..1 or null: 1 minus the
  share of reference notes judged a likely recognition error), `noteCounts` and
  `eventCounts` per verdict (`player`, `recognition`, `uncertain`, `ok`), `reasons`
  (at most 32 reason codes of the recognition suspects with their counts), `notes[]`
  and `events[]` (one `{verdict, reasons}` per note and event, at most 6 reason codes
  each, same length as `notes` and `events`) and `signals` (`unvoicedRatio`,
  `medianClarity`, `latencySpreadMs`, `eventsPerNote`, `stopped`). Reason codes are
  checked by shape (`^[a-z][A-Za-z0-9]{0,31}$`), not against a list, so a new heuristic
  version can add codes without a functions deploy. The raw fields stay in the record,
  so stored estimates can be recomputed when `HEURISTIC_VERSION` changes. The estimate
  is for the owner only; the child never sees it.

The body cap is 256 KiB because a record at every cap (400 notes, 200 events, every
optional field and a full estimate) measures about 205 KiB of JSON; a Firestore
document may hold 1 MiB.

**What is stored** in Firestore `spikeNutyAttempts/{attemptId}`: the anonymous device
id, the app build, the user agent (as sent, at most 512 characters), whether the app
runs installed, the screen settings (melody, instrument, tempo, preparation, toggles),
the scores and counts, the note-by-note grading, the raw detected notes (pitch,
timing, clarity, level), the latency figures, whether the attempt ran to the end,
the optional raw signals and recognition estimate above, and the server times
`receivedAt` and `expireAt`. Every other field of the request is dropped. The
per-device counter lives in `spikeNutyRateLimits/{deviceId}`.

**What is not stored:** no audio, no profile name or profile data, no IP address, no
account. Clients cannot read or write either collection (Firestore rules deny all).

**Retention: 180 days.** Every attempt gets `expireAt` = receipt + 180 days, every
counter `expireAt` = end of its one-hour window + 1 day, and Firestore TTL deletes the
documents after that time (usually within a day). The TTL policies are declared in
`firestore.indexes.json` (`fieldOverrides` with `"ttl": true` on `expireAt` for both
collections) and are deployed with `npx firebase-tools deploy --only firestore:indexes`
(part of `--only firestore`). If the deploy does not create them, set them in the
Firebase console (Firestore, TTL) or with:

```sh
gcloud firestore fields ttls update expireAt --collection-group=spikeNutyAttempts --enable-ttl
gcloud firestore fields ttls update expireAt --collection-group=spikeNutyRateLimits --enable-ttl
```

**Going live is a manual owner step.** CI builds and tests the functions but never
deploys them, so the new routes exist only after the owner runs
`npx firebase-tools deploy --only functions,firestore`. PR previews call the live
`api` through the same `/api/**` rewrite, so until that deploy the app's sends fail
(silently) on previews too.

## Owner statistics

Two read-only routes of the same `api` function give the owner the aggregates and the
raw records of the spike telemetry. Both need the header `X-Admin-Key` with the value
of the secret `SPIKE_NUTY_ADMIN_KEY` (without it or with a wrong one: `401`; while the
secret is empty: `503`).

- `GET /api/spike-nuty/stats?from=YYYY-MM-DD&to=YYYY-MM-DD` - attempts and devices,
  normal end vs Stop, a score histogram, latency medians per device class (`ios`,
  `android`, `desktop`, `other`), the octave / twelfth error rates, and the
  automatic recognition estimate (below): `estimateSource`, `estimate` and `repeats`.
- `GET /api/spike-nuty/export?from=…&to=…&format=json|csv` - every stored attempt of
  the range, as JSON or as a CSV download (one row per attempt; the note list and the
  raw events are JSON text in their own columns, followed by the estimate columns
  `heuristicVersion`, `estimatedAccuracy`, `estimateSource` (`stored` / `recomputed`)
  and `estimateReasons`, the JSON reason counts of the notes judged recognition errors).

**Recognition estimate in the stats.** Every attempt is counted with one estimate of
the heuristic (`functions/src/spike-nuty/recognition-estimate.ts`): the estimate stored
with the attempt when its `heuristicVersion` is the current `HEURISTIC_VERSION` and its
note and event lists match the record, otherwise one recomputed on the fly from the raw
notes and events (records without an estimate, older heuristic versions).
`estimateSource: { stored, recomputed }` counts both. `estimate` holds:

- `accuracyHistogram` - ten buckets of the estimated accuracy over 0..1 (the last one
  includes 1), `noAccuracy` (attempts without reference notes), `meanAccuracy`,
  `medianAccuracy`;
- `topRecognitionReasons` - reason codes of the notes judged recognition errors
  (`octaveJump`, `shortEvent`, `missingLoud`, …), summed over the attempts, most
  frequent first;
- `byMelody`, `byDeviceClass` and `daily` (UTC day of `receivedAt`) - attempts and mean
  estimated accuracy each; `byExpectedNote` - per expected note (`extra` for notes
  nobody asked for) the number of notes and how many were judged `player`,
  `recognition`, `uncertain` and `ok`;
- `signals` - medians over the attempts of the share of frames without a pitch, the
  clarity, the onset spread and the events per note, plus the share of stopped
  attempts.

`repeats` finds the same device playing the same melody again: consecutive attempts of
one `deviceId` and `melodyId` at most 5 minutes apart (`REPEAT_WINDOW_MS`) are a pair,
and a pair whose scores differ by at least 30 points (`REPEAT_SCORE_DIFF`) is
divergent; `medianAccuracyDiff` is the median difference in estimated accuracy of the
divergent pairs. Many divergent repeats with a large accuracy difference point at the
recognition, not the player.

Both days are inclusive (UTC, on `receivedAt`); the default is the last 30 days and the
range is at most 366 days. One call reads at most 10 000 attempts; `truncated: true`
(CSV: header `X-Truncated: true`) means there are more, so ask for a shorter range.

```sh
curl -H "X-Admin-Key: $SPIKE_NUTY_ADMIN_KEY" "https://grajek.web.app/api/spike-nuty/stats"
curl -H "X-Admin-Key: $SPIKE_NUTY_ADMIN_KEY" \
  "https://grajek.web.app/api/spike-nuty/export?from=2026-11-01&to=2026-11-30&format=csv" -o attempts.csv
```

The same through the script (reads the key from `SPIKE_NUTY_ADMIN_KEY`, never prints
it, writes to stdout; `--help` lists the options):

```sh
SPIKE_NUTY_ADMIN_KEY=... node functions/scripts/spike-nuty-stats.mjs stats --from 2026-11-01
SPIKE_NUTY_ADMIN_KEY=... node functions/scripts/spike-nuty-stats.mjs export --format csv > attempts.csv
```

Against the emulators, add `--base http://127.0.0.1:5001/demo-grajek/europe-central2/api`
and use the dummy key from `functions/.secret.local`.

### Recompute estimates

After a change to the heuristic (and a bump of `HEURISTIC_VERSION`), store the new
estimates on the raw records with `functions/scripts/recompute-estimates.mjs`. It is a
dry run unless `--write` is given: it prints how many attempts it read, how many are
already current, how many would change (no estimate, another heuristic version) and the
accuracy changes. A write updates only the field `estimate`, in batches of 400. It runs
only against the Firestore emulator (`FIRESTORE_EMULATOR_HOST` set, which wins over
`--project`) or a project named with `--project`; without either it refuses to start.
`--from` / `--to` limit it to days of `receivedAt` (UTC, inclusive). Build first:

```sh
pnpm --dir functions build
# emulator (another terminal: pnpm --dir functions emulators)
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node functions/scripts/recompute-estimates.mjs
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node functions/scripts/recompute-estimates.mjs --write
# production: dry run first, then the same with --write
gcloud auth application-default login
node functions/scripts/recompute-estimates.mjs --project <project-id> --from 2026-11-01
node functions/scripts/recompute-estimates.mjs --project <project-id> --from 2026-11-01 --write
```

The stats do not need the recompute: they already recompute old or missing estimates
on the fly. Storing them makes the export and the raw documents agree with the stats.

**Manual step before the next functions deploy.** `api` now requires the secret
`SPIKE_NUTY_ADMIN_KEY`; a `firebase deploy --only functions` without it fails. Set it
once, **before** that deploy, to a long random value and keep the value for yourself:

```sh
openssl rand -hex 32   # copy the output
npx firebase-tools functions:secrets:set SPIKE_NUTY_ADMIN_KEY   # paste it
npx firebase-tools deploy --only functions,firestore
```

**Rotate the key** the same way: run `functions:secrets:set SPIKE_NUTY_ADMIN_KEY` with
a new value, then `npx firebase-tools deploy --only functions` so `api` picks up the
new version; the old key stops working with that deploy. Old secret versions can be
removed with `npx firebase-tools functions:secrets:prune`.
