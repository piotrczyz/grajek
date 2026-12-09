# Fix round 1 evidence (increment 1)

Findings fixed: F1, F2, F3, F4, F5, F6, F7 (all `FIX`). F8-F13 ACCEPT, untouched.

| Check | Command | Result |
|---|---|---|
| Red-first | new/changed tests in `src/ui/composites.test.tsx` run with the fixed components stashed (`vitest run src/ui`) | 5 failed: AppFrame status slot, Calendar list name/aria, ChoiceGrid keyboard, HeroLink aria-label, WeekStrip names and played tint; 42 passed |
| Green | `corepack pnpm exec vitest run src/ui` with the fix | 4 files, 47/47 passed |
| Full suite | `corepack pnpm exec vitest run` | 1297 passed (baseline 1291 + 6 new), 0 failed |
| Typecheck, lint | `corepack pnpm typecheck`, `corepack pnpm lint` | exit 0, exit 0 |
| Build | `corepack pnpm build` | exit 0 |
| e2e (changed shell) | `playwright test e2e/design-smoke.spec.ts` against own `vite preview` | 7 passed |

Notes: F7 Passthrough on BeatBar/RowList/Notice is a type widening (runtime already spread `rest`), so its test is not red-first; F1 moves `UpdateBanner` into `AppFrame`'s `status` slot (inside the `data-mode` root, below `<main>`). F2 moves `Calendar`'s `label` from a wrapping group to the `<ul>`. F5 adds `Notes` (README row added). `src/ui/radioKeys.ts` is the shared arrow-key helper (F4).
