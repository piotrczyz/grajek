---
change_id: mikrofon-telefonu-przy-sluchawkach
title: Record from the phone microphone while listening on headphones
status: archived
created: 2026-12-13
updated: 2026-12-13
archived_at: 2026-12-13T16:14:57Z
---

## Notes

https://github.com/piotrczyz/grajek/issues/78

<!-- rs-feature · track: feature · client: piotr@rocksoft.pl · repository: grajek -->

## Summary

When headphones with their own microphone are connected, including Bluetooth
headphones such as AirPods, Grajek should keep playing its sound in the
headphones and record from the phone's built-in microphone instead of the
headset microphone. The client uses AirPods with an iPhone and wants this to
work there first.

## Problem & context

- **Who / when:** a player who practises with headphones on, in every mode
  that listens through the microphone. The client's own setup is an iPhone
  with AirPods.
- **What it costs today:** with headphones that have a microphone, the phone
  may record from the headset microphone instead of the phone. With Bluetooth
  headphones this may also lower the quality of both playback and recording.
  Not yet measured on a device.
- **Current system:** Graj (minutes counter and note recognition), Dograj się
  (recording a layer over the backing) and Sprawdź melodię all open the
  microphone the same way and take whatever microphone the system gives by
  default. With wired headphones that have no microphone the wanted behaviour
  already happens on its own. Dograj się shows the tip "W słuchawkach
  przewodowych nagrasz tylko swój instrument."

## Scope

### In scope

1. The player connects headphones (wired with a microphone, or Bluetooth) and
   opens Graj, Dograj się or Sprawdź melodię.
2. The player starts the session as today, with no new screen or setting.
3. Grajek's sound plays in the headphones.
4. Grajek listens and records through the phone's built-in microphone.
5. When the device does not allow this arrangement, the session starts as it
   does today.

### Out of scope (non-goals)

- A manual microphone picker — the client chose automatic selection only.
- Correcting or calibrating Bluetooth delay in Dograj się — deferred until the
  client has tested on an iPhone with AirPods; a follow-up issue if takes are
  audibly shifted.
- Choosing the output device from the app — the phone decides where sound goes.
- Blocking recording on Bluetooth headphones — the client chose to keep
  recording available.
- Changing the wired-headphones tip in Dograj się — it stays until Bluetooth
  is confirmed on a device.

## Success criteria

- **Primary:** on an iPhone with AirPods, the player hears the backing in the
  AirPods and the Dograj się take holds the instrument as picked up by the
  iPhone's microphone.
- **Secondary:** the same holds for wired headphones that have a microphone.
- **Guardrails:** sessions without headphones and with wired headphones
  without a microphone behave exactly as today; nothing leaves the phone;
  starting a session does not get noticeably slower.

## Requirements

- FR-001: A player with headphones connected is recorded through the phone's
  built-in microphone, automatically, in Graj, Dograj się and Sprawdź melodię.
  Priority: must-have. Change: new
- FR-002: A player with headphones connected hears Grajek's sound in the
  headphones while the microphone is in use. Priority: must-have. Change: modified
- FR-003: A player on a device that does not allow this arrangement can still
  start the session, which then behaves as today. Priority: must-have. Change: new
- FR-004: A player without headphones, or with wired headphones without a
  microphone, can still use every microphone mode exactly as today.
  Priority: must-have. Change: preserved
- FR-005: A player who refuses microphone access, or has no microphone, still
  gets today's explanation. Priority: must-have. Change: preserved

## Acceptance criteria

### AC-01: Dograj się on Bluetooth headphones

- **Given** an iPhone with AirPods connected and Grajek open in Dograj się
- **When** the player records a layer over the backing and plays the take back
- **Then** the backing was heard in the AirPods during recording, and the take
  holds the sound picked up by the iPhone's microphone (a tap on the iPhone's
  microphone is audible in the take, a tap on an AirPod is not)

### AC-02: Graj and Sprawdź melodię on Bluetooth headphones

- **Given** an iPhone with AirPods connected
- **When** the player starts Graj or Sprawdź melodię
- **Then** the sound plays in the AirPods and the minutes counter, note
  recognition and melody check react to the instrument played next to the iPhone

### AC-03: Wired headphones with a microphone

- **Given** a phone with wired headphones that have their own microphone
- **When** the player starts any microphone mode
- **Then** the sound plays in the headphones and the phone's built-in
  microphone is the one listening

### AC-04: Device does not allow the arrangement

- **Given** a device on which the phone's built-in microphone cannot be chosen
  while headphones are connected
- **When** the player starts a microphone mode
- **Then** the session starts with the microphone the system gives by default,
  as today, with no error shown

### AC-05: No headphones

- **Given** a phone with no headphones connected
- **When** the player starts any microphone mode
- **Then** everything behaves exactly as before this change

### AC-06: Microphone access refused

- **Given** the player has refused microphone access
- **When** the player starts a microphone mode
- **Then** the same explanation as today is shown

## Constraints & preserved behavior

- No network requests and nothing uploaded: audio stays on the phone.
- The microphone keeps running without voice processing (no echo cancellation,
  noise suppression or automatic gain), as today.
- The session still starts from a single tap on iOS.
- Takes already stored on the phone keep playing as before.
- No UI change is planned; if one becomes necessary it follows
  `context/foundation/design-system.md`.

## Non-functional requirements

- Primary target: iOS Safari and the installed PWA on iPhone with AirPods.
- Android Chrome must not regress.
- Starting a session feels as fast as today.

## Open questions

- Does iOS keep the sound in the AirPods once the iPhone's microphone is
  chosen, or move it to the speaker? Unverified; the client will test on an
  iPhone with AirPods. If iOS moves the sound, the app may not be able to
  notice, and a follow-up will be needed.
- Bluetooth delay in Dograj się is not corrected in this scope (client's
  decision). Consequence: takes recorded on Bluetooth headphones may be
  shifted against the backing until a follow-up.
- Bluetooth on Android will not be tested by the client. Consequence: that
  combination rests on the builder's own checks.

## Technical notes from the client

From the analysis done with the client before this issue, not verified on devices:

- All microphone modes go through `openMic` in `src/spike-nuty/audio/mic.ts`,
  which calls `getUserMedia` without a device choice.
- Dograj się takes its alignment from `outputLatency` / `baseLatency` plus the
  microphone track's latency (`alignMsOf` in `src/dograj/audio/recorder.ts`);
  these values may be inaccurate for Bluetooth output.
- Mobile browsers let a page choose the input device but not the output device.
- Microphone names are available only after access is granted and are
  localized by the system.

## Metadata

- **Client:** piotr@rocksoft.pl
- **Repository:** grajek (git@github.com:piotrczyz/grajek.git)
- **Track:** feature
- **Created with:** rocksoft-koda rs-feature 0.10.4

---
<!-- rs-feature:meta -->
- client: piotr@rocksoft.pl
- requested-by: piotr@rocksoft.pl
- track: feature
- plugin: rocksoft-koda/rs-feature 0.10.4
- created: 2026-12-13T16:04:11.536Z

