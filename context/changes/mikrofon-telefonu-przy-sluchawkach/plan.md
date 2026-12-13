# Built-in microphone with headphones connected — Implementation Plan

## Overview
All three microphone modes (Graj, Dograj się, Sprawdź melodię) open the mic through one function, `openMic` in `src/spike-nuty/audio/mic.ts`. This change makes it prefer the phone's built-in microphone when the system default input turns out to be a headset, so the sound stays in the headphones while Grajek listens through the phone. When this cannot be arranged, the session starts exactly as today, silently.

## Current State Analysis
- `openMic` calls `getUserMedia` once with voice processing off and no device choice (`src/spike-nuty/audio/mic.ts:42-51`), wraps the stream in a `MediaStreamAudioSourceNode` and returns `{source, stop}` (`:53-60`); `stop` stops all tracks of that one stream.
- Callers: `src/played-minutes/listener.ts:130` (Graj), `src/dograj/session.ts:114` (Dograj się, called inside the Start tap, before any await), `src/spike-nuty/SpikeScreen.tsx`, `src/melodia/MelodyCheckScreen.tsx:197`. All inject `openMic` as a dependency and only use `Mic.source` and `Mic.stop`; none needs changing.
- `alignMsOf` reads `mic.source.mediaStream.getAudioTracks()[0].getSettings().latency` (`src/dograj/audio/recorder.ts:82-97`), so it follows whichever stream `openMic` returns; no change needed. Bluetooth delay correction is out of scope.
- Errors map to `MicError` kinds `denied | unavailable | other` (`mic.ts:28-36`); screens explain them (FR-005). Only the first `getUserMedia` may throw one.
- Existing unit test mocks a stream with only `getTracks` and no `enumerateDevices` (`src/spike-nuty/audio/mic.test.ts:52-65`); the upgrade step must tolerate that. Playwright e2e uses Chromium fake audio capture (`e2e/graj.spec.ts`, `e2e/dograj*.spec.ts`), whose device label does not match a built-in pattern, so it stays on one `getUserMedia` call.
- Assumption not verifiable here: whether iOS keeps output in AirPods once the built-in mic is chosen, and which labels iOS and Android give the built-in mic. Both are the client's device test (issue "Open questions").

## Desired End State
With headphones that have a microphone connected, `openMic` returns a source fed by the built-in microphone when one can be identified; otherwise it returns the default-input source as today. No UI, no setting, no new error. No headphones: one `getUserMedia` call, same as today.

### Key discoveries
- Device labels and ids are reliable only after permission is granted, and are localized (issue Technical notes), so a device cannot be chosen before the first `getUserMedia`.
- `openMic` is the single choke point (`mic.ts:42`), so one function change covers FR-001 for every mode.

## What we're NOT doing
- No microphone picker, no settings, no UI or copy change (the wired-headphones tip in `src/dograj/copy.ts:12` stays).
- No Bluetooth delay calibration in `alignMsOf`.
- No output-device choice, no blocking of recording on Bluetooth.
- No change to callers, the recorder, the worklet or the audio graph.

## Implementation Approach
Two-step selection inside `openMic` (consult-confirmed, see brief):
1. Open the default stream exactly as today (permission prompt, single tap, errors mapped as today).
2. A guarded "upgrade" step, wrapped in a try/catch that never throws: read the active track's `deviceId` and label; list `audioinput` devices via `enumerateDevices`; if the active device already looks built-in, or no candidate exists, return the first stream (one call, as today). A candidate is a device other than the active one whose label matches a built-in pattern (for example iPhone, iPad, built-in, internal, Polish "wbudowany") and does not match an external pattern (bluetooth, airpods, headset, buds, usb). Open a second stream with the same three voice-processing-off constraints plus `deviceId: {exact}`; verify the new track's `deviceId` is the requested one; only then stop the first stream and use the second. Any throw, mismatch or no match keeps the first stream.
`stop()` stops whichever stream ended up active.
Rejected: enumerate-first (labels empty before permission); negative-pattern-only selection (could pick virtual or car devices; a wrong pick costs a silent fallback at best); `groupId` heuristics (unreliable on iOS). The classifier is a small pure function so patterns can be extended after the client's device test.

## Increments
| # | Name | Phases | Depends on | User-visible | Status | PR |
|---|---|---|---|---|---|---|
| 1 | Prefer the built-in microphone | 1 | — | yes | in-progress | — |

## Phase 1: Prefer the built-in microphone in openMic
### Overview
Add the guarded upgrade step to `openMic` and cover it with unit tests (written first).

### Required changes
#### 1. Mic selection
- **File**: `src/spike-nuty/audio/mic.ts`
- **Goal**: after the default stream is open, switch to the built-in microphone when the default is a headset and a built-in input can be identified; otherwise keep today's behaviour.
- **Contract**: `openMic(ctx): Promise<Mic>` signature and `MicError` behaviour unchanged. Constraints on every `getUserMedia` call keep `echoCancellation`, `noiseSuppression`, `autoGainControl` all `false`. The first stream is stopped only after the second is confirmed (its track `deviceId` equals the requested one). The upgrade step never throws and never adds a second prompt-causing path to the no-headphones case: no candidate means exactly one `getUserMedia` call. The pure classifier (label to built-in / external / unknown) is exported or testable in the same file.
#### 2. Unit tests
- **File**: `src/spike-nuty/audio/mic.test.ts`
- **Goal**: prove the cases below and keep the existing five tests green.
- **Contract**: cases: headset default plus built-in candidate switches (second call carries `deviceId: {exact}` and the three processing flags `false`, first stream stopped, `stop()` stops the second stream); default already built-in gives one call; no candidate gives one call; second `getUserMedia` rejects keeps the first stream and throws nothing; second track reports another `deviceId` keeps the first and stops the second; `enumerateDevices` missing or rejecting keeps the first; an external-looking label (for example "AirPods") is never chosen; permission denied on the first call still yields `denied` (AC-06).

### Success criteria
#### Automated
- `pnpm test -- src/spike-nuty/audio/mic.test.ts` passes, including the new cases.
- `pnpm test` passes (callers' tests unchanged and green).
- `pnpm lint && pnpm typecheck` passes.
- `pnpm build` succeeds.
#### Manual
- On an iPhone with AirPods: in Dograj się the backing is heard in the AirPods and a tap on the iPhone's microphone is audible in the take (AC-01); Graj and Sprawdź melodię react to the instrument near the iPhone (AC-02). Client device test.
- Without headphones, and with wired headphones without a microphone, every mode behaves as before (AC-05).

## Testing Strategy
Vitest unit tests with stubbed `navigator.mediaDevices` (as in the existing `mic.test.ts`); no e2e change (Chromium fake device matches no built-in pattern). Platform behaviour of iOS and Android Bluetooth is verified by the client on device.

## Performance Notes
Only a session with headphones pays one extra `enumerateDevices` and one extra `getUserMedia`; otherwise nothing is added beyond `enumerateDevices`.

## References
- `context/changes/mikrofon-telefonu-przy-sluchawkach/change.md` (issue #78), `plan-brief.md`
- `src/spike-nuty/audio/mic.ts`, `src/dograj/session.ts:111-115`, `src/dograj/audio/recorder.ts:82-97`

## Progress

### Phase 1: Prefer the built-in microphone in openMic
#### Automated
- [x] 1.1 `pnpm test -- src/spike-nuty/audio/mic.test.ts` passes, including the new cases — 23b1c5d
- [x] 1.2 `pnpm test` passes — 23b1c5d
- [x] 1.3 `pnpm lint && pnpm typecheck` passes — 23b1c5d
- [x] 1.4 `pnpm build` succeeds — 23b1c5d
#### Manual
- [ ] 1.5 On an iPhone with AirPods, Dograj się plays the backing in the AirPods and the take holds the iPhone microphone; Graj and Sprawdź melodię react to the instrument near the iPhone
- [ ] 1.6 Without headphones, and with wired headphones without a microphone, every mode behaves as before
