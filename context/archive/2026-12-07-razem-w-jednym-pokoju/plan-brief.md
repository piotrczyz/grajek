# Razem w jednym pokoju — Plan Brief
Full plan: `context/changes/razem-w-jednym-pokoju/plan.md` · slice text and owner directions: `change.md` · roadmap slice S-08 and open question 11 (`context/foundation/roadmap.md`) · PRD v2 US-04, FR-005 · ADR 0006, 0001, 0002 · test card F4

Skipped: rs-research (Jev unavailable, dry mode; a direct read of the Graj engine, sequencer, session, start shell and the backend files was enough), rs-frame (Jev unavailable; the slice states an outcome and the owner's direction, no cause or fix to test; the one open design question went to a consult).

## What & why
S-08 lets several players in one room start together and follow the same tempo and chords on their own phones; the sound travels through the air, nothing goes over the network (ADR 0006). The owner asked for a first version that only leads, without listening; test F4 decides later whether Together listens at all.

## Starting point
Graj (S-01) plays a generated backing track that is already a pure function of piece, style, key and step, but every phone starts at step 0 on its own audio clock. The start screen has a disabled Razem entry. The server side is deny-all Firestore plus one `api` function; the app has no Firebase client SDK.

## Desired end state
Razem opens a screen where one player picks style, tempo and key and gets a 4-character room code and a link; others type the code or open the link. Every phone starts on the next bar line of a shared wall-clock grid and plays the same chords at the same time, with no microphone, no network and nothing saved.

## Complexity
MEDIUM — one increment, four phases. New pure modules (grid, room code), two small optional capabilities in the S-01 sequencer and engine (start on a step at a given audio time, rejoin the grid after a stall), a no-microphone session, one screen and a route. No backend, rules, schema or dependency change. The real unknown (phone clock skew) is acoustic and belongs to test F4.

## Key decisions made
| Decision | Choice | Why | Source |
|---|---|---|---|
| Increments | one, four phases | owner: as few as sensible; fits the budget (rs-core §8) | Issue |
| Research / framing | skipped | Jev unavailable (dry mode); outcome stated, code read directly | Auto |
| How phones find each other (roadmap Q11) | Serverless: settings packed into a 4-character room code (also a `#razem/<code>` link); music is a pure function of the code and the shared wall clock; each phone starts on the next bar line of a grid anchored to Unix time | advisor (HIGH confidence): no network needed in the room, no personal data, no backend contract, rules or dependency change (`firestore.rules:5-9` stays deny-all), ADR 0001/0006 respected; a server room would still depend on phone clocks and adds an anonymous write endpoint | Consult |
| Server alternatives (Firestore room via `api`, direct Firestore, WebRTC) | not built | need internet, abuse and cleanup, SDK and looser rules, or n-1 QR exchanges | Consult |
| Shared start | each phone enters on the next bar line (at least 0.3 s ahead) with a "Wchodzimy za N s" count; phones tapping in the same bar start on the same instant; no "start moment" is stored in the code | a stored anchor goes stale; the loop is one 4-bar progression so any bar line is a valid entry | Consult |
| Clock | injected `Clock`, default `Date.now`, mapped to the audio clock once when the context runs; no server offset | advisor: an HTTP offset is only accurate to about RTT/2, no better than OS-synced clocks; add a stateless `/api/time` only if F4 shows more than about 50-100 ms skew | Consult |
| Settings while playing | locked (no style, tempo or key changes); to change, make a new room | a change would take that phone off the grid, and propagating it needs a channel (server polling), a product call after F4 | Consult |
| Code content | piece index (3 bits), style index (3), key (4), tempo step (5), one check character; 32-symbol unambiguous alphabet | typeable at arm's length, a typo is caught, short enough to say aloud | Consult |
| Throttled tab / stall | engine `resync` jumps to the next bar line instead of skipping ahead | the S-01 skip would silently leave the grid (`engine.ts:76`) | Consult |
| Microphone, saving, instrument | none: no listening, no played minutes, nothing saved, no instrument choice | owner: leads only; ADR 0006; listening is F4's question | Issue |
| Together in the main chunk | yes, not lazy | works offline and starts without an extra fetch, as Graj | Auto |
| Room link and QR | link and typed code only; share via Web Share, else copy | a QR generator is a new dependency or 400 lines for a feature a 4-character code covers | Auto |
| Existing tests that assert Razem disabled | updated (`StartShell.test.tsx`, `e2e/graj.spec.ts`); README line | Razem is now live; Dograj się stays "wkrótce" | Auto |
| Practice log and spike | untouched | owner direction | Issue |
| Gamification | none | ADR 0002 | Auto |

## Scope
In: grid and room-code modules, sequencer start step and seek, engine start-at and resync, Together session, screen, `#razem` routes, Razem entry switched on, e2e spec, README. Out: microphone and listening, server or Firestore, QR, presence list, live changes by a leader, clock-offset endpoint, manual nudge, wake lock, instrument choice, new pieces or styles, hints, snapshot, overdub.

## Architecture / Approach
`src/together/` (grid, roomCode, session, screen, copy) on top of `src/graj/` (repertoire data, sequencer, engine, theory), which gains two optional options and nothing else. The screen sits behind a new `razem` hash route in `StartShell`.

## Increments at a glance
| # | Delivers | Depends on | User-visible | Key risk |
|---|---|---|---|---|
| 1 | Together: shared start, tempo and chords in one room | — (stacked on S-01's branch by the orchestrator) | yes | phone clock skew and output latency |

## Phases at a glance
| Phase | Increment | Delivers | Key risk |
|---|---|---|---|
| 1 | 1 | grid, room code, sequencer start/seek, engine start-at/resync | keeping Graj's behaviour identical by default |
| 2 | 1 | no-microphone session on the shared grid | iOS resume order; wall clock to audio clock mapping |
| 3 | 1 | screen, routes, Razem entry | read-only join view and clear copy |
| 4 | 1 | e2e, README, real-phone checks | existing specs and manual room test |

## Open risks & assumptions
- decision-to-verify: phones' wall clocks and output latency can put the start tens or hundreds of milliseconds apart; only a room test (F4) shows it. Follow-up if skew is above about 50-100 ms: a stateless server-time endpoint behind the same `Clock`, or a manual nudge; a leader who changes tempo live would need a server channel and a new decision. Advisor confidence HIGH on the approach, MEDIUM on the size of the skew.
- A phone whose clock was set by hand is off the grid and the screen does not say so in this version.
- Piece and style are code indexes: reordering the lists changes old codes; the list-size guard test keeps them within 8.
- Manual criteria 4.4-4.6 need real phones and stay pending in an autonomous run.
- The sound only runs while the page is visible (iOS suspends it); the phone's screen timeout can end a session in a long piece (no wake lock in this slice).

## Success criteria (summary)
Unit tests for grid, room code, sequencer and engine options, the session (two phones with different audio-clock origins hear the same chord at the same wall-clock time; no `getUserMedia`, no `fetch`) and the screen; `pnpm test`, lint, typecheck and build stay green; the Playwright suite stays green, including the spike spec, with a new `razem.spec.ts`; no change under `functions/`, `firestore.rules`, `firebase.json` or the dependencies.
