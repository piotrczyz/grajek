# Fix round 1 evidence

Findings fixed: F1, F2 (F3-F7 ACCEPT, untouched).

- F1: new phase `prepare-failed` (render/worklet failure), own copy `PREPARE_FAILED`, shown in the alert slot with "Nagrywaj" back; mic and context released. No longer `mic-failed`.
- F2: `requestEnd` while preparing sets `finishing` at once; `run` checks the flag right after the mic opens and releases before the render; a take ended this way is `done` with `result: null`, and the screen treats that as a cancel and returns to the setup view.

## Automated criteria (touched phases 3-4: session and screen)
- `pnpm vitest run src/dograj` -> 8 files, 66/66 passed.
- `pnpm typecheck` -> exit 0. `pnpm lint` -> exit 0.
- `pnpm build && grep -c recorder-worklet dist/sw.js` -> build exit 0, worklet still precached (1).

## Red-first proof (session.ts and DograjScreen.tsx reverted by hand to HEAD, tests kept)
`pnpm vitest run src/dograj` -> `Tests 5 failed | 61 passed (66)`; failing:
- DograjScreen > says recording could not be prepared, not that the microphone failed
- DograjScreen > returns to the setup view when a take is cancelled while preparing
- session > ends in prepare-failed, not mic-failed, when the backing render fails
- session > ends in prepare-failed when the worklet cannot load
- session > goes to finishing at once on stop while preparing and frees the mic before the render
With the fix restored: 66/66 pass.

## Full suite vs baseline
`pnpm vitest run` -> `Test Files 86 passed (86)`, `Tests 844 passed (844)`. No new failures. Known flake `src/practice-time/PracticeTimeCard.test.tsx:73` (F7) did not fail this run; not chased.
