# Fix round 2 (F5)

`Notes` (src/ui/Notes.tsx) now renders a `<ul>` (passthrough on it) with one `<li>` per item, inline; the ` · ` separator is CSS (`not-last:after:content-['_·_']`, present in the built CSS), so each li text is the bare note. `children` branch dropped; `items` required. README row updated; test asserts UL + listitems `['C','E','G']`.

- Red-first (Notes.tsx reverted): `vitest run src/ui/composites.test.tsx` -> 1 failed | 22 passed (the Notes list test)
- With fix: `vitest run src/ui` -> 4 files, 47/47 pass
- Full suite: 120 files, 1297/1297 pass (baseline 1297, no new failures)
- `pnpm typecheck` exit 0, `pnpm lint` exit 0, `pnpm build` exit 0
