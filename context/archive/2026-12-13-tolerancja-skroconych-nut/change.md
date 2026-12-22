---
change_id: tolerancja-skroconych-nut
title: Slightly shortened notes count as correct in Zagraj i sprawdz
status: archived
created: 2026-12-13
updated: 2026-12-22
archived_at: 2026-12-22T10:10:31Z
---

## Notes

https://github.com/piotrczyz/grajek/issues/76

<!-- rs-feature · track: quick · client: piotr@rocksoft.pl · repository: grajek -->

## Summary

On the hidden "Zagraj i sprawdź" / "Sprawdź melodię" screen (`?spike=nuty`), rhythm grading is too strict. A player who shortens a note slightly, e.g. to take a breath, sees it as wrong: a quarter note played as a dotted eighth, or a half note played as a dotted quarter, shows up in the "Zagrałeś" staff as a shorter note plus a rest. Small shortenings should count as correct and be shown as correct. Note status is also shown by colour only (green/orange/red), which players with colour vision deficiency cannot tell apart, and which may discourage them.

## Problem & context

- **Current system:** example with "Panie Janie": the reference half note G was played as a dotted quarter. Its pitch is green, but "Zagrałeś" renders a dotted quarter plus an eighth rest, so it reads as a mistake. Status per note is green (ok), orange, or red (error), with no other cue.

## Scope

### In scope

1. A played note whose duration is at least 75% of the reference duration counts as rhythmically correct.
2. Such a note is rendered in "Zagrałeś" with the reference duration, and the leftover gap is not shown as a rest.
3. Such a note counts as matched in the "Zgodnie z nutami: X z Y" result.
4. Every note status in the "Zagrałeś" staff can be told apart without relying on colour, and note colours have sufficient contrast on the white background.

### Out of scope (non-goals)

- Tolerance for early or late note starts: the orange status keeps its current meaning.
- Changes to pitch grading.

## Acceptance criteria

### AC-01: Breath-shortened quarter note

- **Given** the reference has a quarter note
- **When** the player plays that pitch as a dotted eighth (75%) followed by silence
- **Then** "Zagrałeś" shows a quarter note in the correct-status style, no rest is drawn, and the note counts as matched in the result

### AC-02: Shortened half note

- **Given** the reference has a half note
- **When** the player plays it as a dotted quarter followed by silence
- **Then** "Zagrałeś" shows a half note with no eighth rest, and it counts as matched

### AC-03: Too short is still flagged

- **Given** the reference has a quarter note
- **When** the player plays it as an eighth note (50%)
- **Then** the note is graded as today (not tolerated)

### AC-04: Missed note stays an error

- **Given** the reference has a note
- **When** the player plays nothing at that point (a rest is detected)
- **Then** it is still shown as an error, as today

### AC-05: Status without colour

- **Given** a graded attempt with ok, orange and error notes
- **When** viewed in greyscale or with a deuteranopia/protanopia simulation
- **Then** each note's status can still be identified, and every status colour has at least 3:1 contrast against the background (WCAG 1.4.1, 1.4.11)

## Constraints & preserved behavior

- Wrong pitch and missed notes are graded exactly as today.
- The orange status and its rules are unchanged.
- The spike telemetry record (`v: 1`, `functions/src/spike-nuty/types.ts`) must stay valid; raw durations/offsets are still sent so recognition estimates remain comparable.

## Open questions

- Form of the non-colour cue (symbols under notes, legend, or other) was left to the team. Consequence: the builder chooses; the owner reviews it on the PR.
- The PRD lists "grading play and sound recognition" as a non-goal; this work stays inside the hidden spike screen and does not change that decision.

## Metadata

- **Track:** quick
- **Repository:** grajek

---
<!-- rs-feature:meta -->
- client: piotr@rocksoft.pl
- requested-by: piotr@rocksoft.pl
- track: quick
- plugin: rocksoft-koda/rs-feature unknown
- created: 2026-12-13T15:19:22.668Z

