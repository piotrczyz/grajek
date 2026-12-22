---
change_id: tempo-grania-na-zywo
title: Players see the tempo they are playing in Graj, Dograj się and Razem
status: archived
created: 2026-12-22
updated: 2026-12-22
archived_at: 2026-12-22T11:17:05Z
---

## Notes

https://github.com/piotrczyz/grajek/issues/80

<!-- rs-feature · track: feature · client: piotr@rocksoft.pl · repository: grajek -->

## Summary

While playing, alone or with others, the player wants to see on the screen the tempo they are actually playing at. It should be one shared component, available in Graj, Dograj się and Razem from the start.

## Problem & context

- **Who / when:** a player practising a piece, or a group playing in one room, who gets no feedback on the tempo they really keep.
- **Current system:** every mode plays a backing at a set tempo, and the app shows only that set tempo. Graj and Dograj się already use the microphone. Razem does not use it at all.
- **What the spike showed (22 December 2026):** tempo can be read from note starts in the microphone signal, on the phone, without a network. When the backing plays from the speaker, a quiet or legato instrument is drowned out and the reading shows the backing's tempo. The backing therefore has to be in the headphones or off for the reading to be the player's.

## Scope

### In scope

1. The player starts Graj, Dograj się or Razem and sees the same tempo component in each.
2. The player says where the backing sounds: speaker, headphones, or (Graj and Razem only) no backing.
3. With headphones or no backing, the component shows the tempo played now next to the tempo that was set.
4. With the speaker, it shows no number and says that headphones, or turning the backing off where offered, will make the tempo visible.
5. In Razem the tempo shown is that of the whole group.

### Out of scope (non-goals)

- Grading the player's tempo — both tempos are only named, in line with the product's "nothing is graded" rule.
- Making the backing follow the player's tempo — not requested.
- Storing the played tempo or adding it to the Migawka — not requested.
- Removing the speaker's sound from the microphone signal — headphones solve it more simply.

## Success criteria

- **Primary:** on a phone with a real instrument and headphones, the player sees a tempo that matches what they play, in all three modes.
- **Guardrails:** played minutes, recordings and the shared start in Razem work as today; no audio leaves the phone.

## Requirements

- FR-001: A player can see the tempo they are playing now, in beats per minute, in Graj, Dograj się and Razem. Priority: must-have. Change: new
- FR-002: A player can say whether the backing sounds from the speaker or in headphones. Priority: must-have. Change: new
- FR-003: A player in Graj or Razem can play without the backing sound. Priority: must-have. Change: new
- FR-004: A player sees no number when the app is not sure of the tempo. Priority: must-have. Change: new
- FR-005: A group in Razem can see the tempo of the whole group. Priority: must-have. Change: new
- FR-006: A player with headphones that have their own microphone is heard through the phone's microphone, using the solution from #78 / PR #79. Priority: must-have. Change: modified
- FR-007: A player can still use every mode with the backing on the speaker, as today. Priority: must-have. Change: preserved

## Acceptance criteria

### AC-01: Tempo in Graj

- **Given** Graj with the backing in headphones or off, and the set tempo at 100 BPM
- **When** the player plays steadily at about 90 BPM for 10 seconds
- **Then** the component shows a value within 4% of 90 BPM, next to the set 100 BPM

### AC-02: Tempo in Dograj się

- **Given** headphones chosen before recording over a backing
- **When** the player records
- **Then** the component shows the played tempo during the recording, and the saved take is the same as without the component

### AC-03: Tempo of the group in Razem

- **Given** everyone in the room has the backing in headphones or off
- **When** the group plays together
- **Then** a phone that listens shows one tempo for the whole group

### AC-04: Backing on the speaker

- **Given** the backing sounds from the speaker
- **When** the player plays in any of the three modes
- **Then** no tempo number is shown, and the component says what to change to see it

### AC-05: Unclear tempo

- **Given** the component is listening
- **When** there is silence, or note starts are too irregular to name a tempo
- **Then** no number is shown and a short neutral message is shown instead

### AC-06: Microphone refused

- **Given** the player has refused microphone access
- **When** they choose headphones or no backing
- **Then** the usual microphone explanation is shown and the mode keeps working

### AC-07: Microphone in Razem

- **Given** Razem with the backing on the speaker
- **When** the group plays
- **Then** the microphone is not opened; it opens only after headphones or no backing is chosen, and closes when the session ends

### AC-08: Backing returns to the speaker in Graj

- **Given** Graj was played without the backing
- **When** the player turns it back on through the speaker and stops playing
- **Then** the backing itself is not counted as played minutes

## Constraints & preserved behavior

- Depends on PR #79 (phone microphone with headphones connected). Build on it; do not write a second solution. It is open and not yet tested on an iPhone with AirPods.
- Everything is computed on the phone; no audio is sent or stored for this feature.
- Microphone voice processing stays off, as today.
- Sessions still start from a single tap on iOS.
- The interface follows `context/foundation/design-system.md`.
- Two existing Together expectations change on purpose: "no microphone" and "no controls while playing". The room's style, tempo and key stay locked.

## Non-functional requirements

- First reading after about 5 seconds of playing, refreshed about once a second.
- Works offline, on iOS Safari, the installed PWA on iPhone, and Android Chrome.

## Open questions

- Not confirmed by the client: the speaker / headphones / no backing choice is a proposal that came out of the spike.
- Accuracy on real phone recordings is unknown. The spike used takes assembled from real instrument samples. Consequence: the thresholds may need tuning after a test on a phone.
- In Dograj się over someone else's recording the tempo is not known in advance. Consequence: the reading may be half or double of what the player counts.
- Opening the microphone during Razem may change the volume or timing of the backing on an iPhone. Consequence: this needs a check on a device.

## Technical notes from the client

The client asked for one shared component for all modes and pointed to the existing headphones spike. The notes below come from the spike done for the client, not from the client directly.

- Method: spectral flux at about 100 frames per second, autocorrelation over the last 8 seconds, one estimate per second, median of three, hidden below a confidence of 0.15. The set tempo is used as a hint and limits the search, which removes half and double readings.
- Synthetic results with a hint, counting only readings that were shown: piano and guitar 100% within 4%, shown 99% of the time; clarinet 98%, shown 68%; three instruments together 100%, shown 85%. Without a hint, 84–89% were right.
- Clarinet at 90 BPM with the backing at 100 BPM mixed in 20 dB quieter: only 20% of shown readings were right.
- An unfinished draft is on the branch `claude/project-thread-ahifyt` (commit 6e69c81), based on the branch of PR #79. It has the tracker and component in `src/tempo/` and first wiring in all three modes. Type check and lint pass; 1,230 unit tests pass and 3 fail in Razem because they describe the mode without a microphone or controls. It has no tests of its own and was not run in a browser. Use it as a reference or replace it.

## Metadata

- **Client:** piotr@rocksoft.pl
- **Repository:** grajek (git@github.com:piotrczyz/grajek.git)
- **Track:** feature
- **Created with:** rocksoft-koda rs-feature 0.10.6

---
<!-- rs-feature:meta -->
- client: piotr@rocksoft.pl
- requested-by: piotr@rocksoft.pl
- track: feature
- plugin: rocksoft-koda/rs-feature 0.10.6
- created: 2026-12-22T10:05:21.424Z

