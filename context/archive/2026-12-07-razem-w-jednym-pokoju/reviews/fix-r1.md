# Fix round 1 (increment 1)

Findings fixed: F1, F2. F3, F4, F5 are ACCEPT (untouched).

- F1: `parseRoomHash` (src/together/roomCode.ts) returns `null` on a malformed percent-escape. New tests: `roomCode.test.ts` "treats a malformed percent-escape as no code" and `StartShell.test.tsx` "still renders Together with no code when the room link is malformed".
- F2: e2e/razem.spec.ts starts the `waiting` assertion before the clicks and awaits it together with the playing checks.

## Red with the fix reverted (roomCode.ts from HEAD)
`pnpm exec vitest run src/together/roomCode.test.ts src/start/StartShell.test.tsx`
```
FAIL  src/start/StartShell.test.tsx > Razem > still renders Together with no code when the room link is malformed
URIError: URI malformed
FAIL  src/together/roomCode.test.ts > room hash > treats a malformed percent-escape as no code instead of throwing
URIError: URI malformed
Tests  2 failed | 16 passed (18)
```
## Green with the fix
Same command: `Tests  18 passed (18)`.

## Full suite vs baseline (round 1: 829 passed, 0 failed)
`pnpm exec vitest run`: `Test Files  81 passed (81)`, `Tests  831 passed (831)` (+2 new, no new failures).

## Other checks
- `pnpm lint`: exit 0. `pnpm typecheck`: exit 0. `pnpm build`: exit 0 (PWA files generated).
- `pnpm test:e2e`: `25 passed (40.1s)`.
