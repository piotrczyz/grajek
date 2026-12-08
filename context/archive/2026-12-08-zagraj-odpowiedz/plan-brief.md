# Zagraj odpowiedź — Plan Brief
Full plan: `context/changes/zagraj-odpowiedz/plan.md` · slice text and owner directions: `change.md` · roadmap slice S-03 (`context/foundation/roadmap.md`) · PRD v2 FR-011, US-02 · ADR 0002

Skipped: rs-frame (Jev p=0.16: the slice states an outcome, no cause or fix to test); rs-research (Jev unsure; the `src/graj/` module is small and the S-01/S-02 plans plus a direct read of the sequencer, engine, voices, session, screen and level test were enough).

## What & why
The third piece of the Graj entry: a "play an answer" game. The app plays a short phrase over the running backing, the player answers in their own way in the next bar, and the app never says whether the answer was right (slice risk: it must not feel like an exam).

## Starting point
Graj plays a generated backing (pure sequencer, eighth-note steps, changes adopted on the bar line), shows the chord and the fitting notes, and counts minutes with a microphone that also hears the speaker, which is why every style is held to a 2x level bound. There is no melodic lead voice and no game.

## Desired end state
A "Zagraj odpowiedź" button on the playing screen. From the next bar line: one bar of an app phrase ("Posłuchaj…"), one bar for the player ("Twoja kolej! Odpowiedz po swojemu"), repeating with new phrases, over the backing whose controls and hints keep working. "Koniec zabawy" turns it off; Stop works as before. No reaction to the answer, ever.

## Complexity
MEDIUM — one increment, three phases, about a dozen files in one module, no schema, dependency or contract change. The risk is not the logic but the microphone counter hearing the app's phrase as the player; the extended level test guards it, a phone check confirms it.

## Key decisions made
| Decision | Choice | Why | Source |
|---|---|---|---|
| Areas | one area A1 (S-03), one increment | orchestrator's split; owner: as few increments as sensible | Orchestrator |
| Increments | one increment, three phases | fits the budget (rs-core §8); a game without its screen is not deployable on its own | Auto |
| Research / framing | framing skipped, research skipped | Jev p=0.16 on framing; research unsure, module small and read directly | Jev (p=0.16) / Auto |
| Where the game lives | inside the running Graj session, toggled while the backing plays | PRD v2 FR-011 "part of the Graj entry" (`prd-v2.md:169`); keeps harmony and minutes counting | Auto |
| Turn shape | alternating bars, call first, starting at the next bar line; one bar call, one bar answer | the sequencer already adopts changes on the bar line (`sequencer.ts:198`); one bar is 2.4-3 s at default tempos, short enough for children | Auto |
| Reaction to the answer | none: no listening, no comparison, no score, no count of answers, copy test forbids judging words | slice risk, owner direction, US-02 criterion (`prd-v2.md:84`), ADR 0002 | Issue |
| Phrase source | generated per call bar from a rhythm data list and the chord's `SCALES` notes (`hints/scales.ts:9`), ending on a chord tone, injected `random` | follows key and chord changes for free; fixed phrases repeat; deterministic tests | Auto |
| Phrase display | phrase notes not shown; the hint panel stays | showing notes to copy makes a right answer | Auto |
| Level discipline | new `'lead'` voice inside the existing 2x bound, call and answer bars together; master gain fixed; comp may be trimmed in call bars | the counter hears the speaker (`level.test.ts`, `heard.ts`); master plan review warns about the mic taking the backing for the player | Auto |
| State shape | `GrajState.game { on, turn }`, `setGame(on)`, engine `onTurn` like `onChord` | one pattern already used for chords (`engine.ts:83-86`) | Auto |
| Stored session, minutes, practice log, spike | untouched; no new field | owner: keep log and screens working; nothing in the slice needs storage | Issue |

## Scope
In: `src/graj/answer/` (phrase generator, rhythm data), sequencer game layer and `'lead'` voice, voices, engine `setGame`/`onTurn`, session `game` state, screen button and turn line, copy and copy test, extended level test, one e2e test, a README sentence. Out: answer listening or rating, phrase notation, recording the answer (S-06), snapshot (S-04), new pieces/styles/qualities, storage changes.

## Architecture / Approach
`answer/phrase.ts` (pure) → `sequencer.ts` emits lead events in call bars and `turn` per step → `engine.ts` plays them and reports `onTurn` → `session.ts` holds `game` → `GrajScreen` shows the button and the turn line.

## Increments at a glance
| # | Delivers | Depends on | User-visible | Key risk |
|---|---|---|---|---|
| 1 | "Play an answer" game in Graj | — (stacked on S-02's branch by the orchestrator) | yes | the counter hears the app's phrase as playing |

## Phases at a glance
| Phase | Increment | Delivers | Key risk |
|---|---|---|---|
| 1 | 1 | phrase generator, sequencer game layer, lead voice, level test | level budget with the lead on |
| 2 | 1 | engine `onTurn`, session state, screen and copy | screen space on a 360 px phone |
| 3 | 1 | e2e flow, README | bar-timed text in e2e |

## Open risks & assumptions
- Assumption: a fixed one-bar call / one-bar answer suits every tempo of the three styles (60-140 BPM); if children need longer, the cycle length is one constant.
- The phone checks (audibility, minutes not counted from the app's phrase, feel of the game) are Manual and stay pending in an autonomous run.

## Success criteria (summary)
Unit tests for phrases over all keys and qualities, the sequencer's game layer, the level test with the game on, engine/session/screen/copy tests; one e2e flow; lint, typecheck, build and the full e2e suite green.
