# Fix F-01 dependency in test cards F1, T1 and T2 — Implementation Plan

## Overview
**Path**: fast
The test cards F1, T1 and T2 and their rows in the tests README name F-02
(accounts, stage 2) as a required roadmap slice; the slice they need is F-01
(played minutes). Replace the reference; F1 already lists F-01, so F-02 is
only dropped there. Out of scope: every other text of the cards, the roadmap
and the PRD (checked: no other card and no roadmap or PRD text has the same
mistake).

## Key decisions
| Decision | Choice | Why | Source |
|---|---|---|---|
| Fast path gate 2 | Passes: 4 prose files, 1 phase, no migration, contract, dependency or security change | `F1-playing-with-a-backing-track.md:3`, `T1-backing-track-and-microphone.md:3`, `T2-recognizing-notes-in-free-playing.md:3`, `README.md:7,13,14` hold the reference | Auto |
| Research and framing | Skipped | The issue owner's comment states the exact replacement | Auto |
| F1 and its README row | Drop F-02, keep F-01 | F-01 is already listed next to F-02 (`README.md:7`); roadmap `roadmap.md:33` gives S-01 only F-01 as a prerequisite | Auto |
| T1 and T2 | Replace F-02 with F-01 | F-01 is played minutes (`roadmap.md:31`); F-02 is accounts, blocked until stage 2 (`roadmap.md:32`) | Auto |

## Increments
| # | Name | Phases | Depends on | User-visible | Status | PR |
|---|---|---|---|---|---|---|
| 1 | Fix F-01 dependency in test cards | 1 | — | no | in-progress | — |

## Phase 1: Fix F-01 dependency in test cards
### Overview
Three cards and three README rows carry the wrong prerequisite slice.

### Required changes
#### 1. Test cards and README
- **File**: `context/discovery/tests/F1-playing-with-a-backing-track.md`, `context/discovery/tests/T1-backing-track-and-microphone.md`, `context/discovery/tests/T2-recognizing-notes-in-free-playing.md`, `context/discovery/tests/README.md`
- **Goal**: the prerequisite slices read F-01 (played minutes) instead of F-02 (accounts)
- **Contract**: only the slice reference changes; no other text in the cards or README

### Success criteria
#### Automated
- `! grep -rq 'F-02' context/discovery/tests` exits 0
- `grep -q 'F-01, S-01, S-02' context/discovery/tests/F1-playing-with-a-backing-track.md` exits 0
- `grep -q 'slices F-01, S-01' context/discovery/tests/T1-backing-track-and-microphone.md` exits 0
- `grep -q 'slices F-01, S-04' context/discovery/tests/T2-recognizing-notes-in-free-playing.md` exits 0
- `git diff --stat main -- . ':!context/changes'` touches only the four files under `context/discovery/tests`
#### Manual
- The three cards read naturally with F-01 as the prerequisite

## Progress

### Phase 1: Fix F-01 dependency in test cards
#### Automated
- [x] 1.1 `! grep -rq 'F-02' context/discovery/tests` exits 0 — 52f00b3
- [x] 1.2 `grep -q 'F-01, S-01, S-02' context/discovery/tests/F1-playing-with-a-backing-track.md` exits 0 — 52f00b3
- [x] 1.3 `grep -q 'slices F-01, S-01' context/discovery/tests/T1-backing-track-and-microphone.md` exits 0 — 52f00b3
- [x] 1.4 `grep -q 'slices F-01, S-04' context/discovery/tests/T2-recognizing-notes-in-free-playing.md` exits 0 — 52f00b3
- [x] 1.5 `git diff --stat main -- . ':!context/changes'` touches only the four files under `context/discovery/tests` — 52f00b3
#### Manual
- [ ] 1.6 The three cards read naturally with F-01 as the prerequisite
