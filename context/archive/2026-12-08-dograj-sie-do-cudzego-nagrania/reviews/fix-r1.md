# Fix round 1

Fixed: F1 (FIX), plus F7 (ACCEPT, folded in as the report allowed). F2-F6 untouched.

- F1: `DograjScreen.tsx` resets the export (`resetExport`: bumps `exportSeq`, clears `exporting`) in `record()` and `again()`; a late `prepareExport` result for an earlier take is dropped via the sequence check.
- F7: `removeTrack` stops playback when the playing take is recorded over the deleted track.
- New test: `DograjTrackScreen.test.tsx` "does not offer an earlier take file after recording again" (prepare A, record B: B shows "Udostepnij", shared file is B's).

## Verification
- Red-first: with the two `resetExport()` calls removed by hand, `vitest run src/dograj/DograjTrackScreen.test.tsx` -> `1 failed | 19 passed`, `AssertionError: expected <button ...> to be null`. Fix restored: passes.
- `pnpm vitest run src/dograj` -> 117 passed.
- Full suite `pnpm vitest run` -> Test Files 93 passed, Tests 901 passed (no failures, baseline flakes did not trigger).
- `pnpm typecheck` exit 0; `pnpm lint` exit 0; `pnpm build` exit 0.
