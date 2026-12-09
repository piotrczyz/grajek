---
change_id: wyglad-atlas-do-wyboru
title: Atlas design as a selectable alternative look
status: implementing
created: 2026-12-09
updated: 2026-12-09
archived_at: null
---

## Notes

Requested by: piotr@rocksoft.pl (request mode, no issue).

Offer the atlas design (grajek-ekrany.html) as an ALTERNATIVE look of the Grajek app, selectable by the user in their profile, while the design now on main stays the default and untouched.

1. The design on main is KEPT untouched and stays the default. Do not restyle or destroy it.
2. The atlas design becomes an ALTERNATIVE, selectable from the profile (Dziennik/profile area), switchable at runtime easily and efficiently (no reload, no loss of screen state), persisted on the device through the existing storage contract (src/storage, profile store) with a safe default = main design; unknown or missing stored values fall back to main.
3. First map what main implements: context/foundation/design-system.md, AGENTS.md, src/design/; list the main design's screens, shared components/patterns and tokens.

Approach: no duplication of screen logic, hooks, copy, storage, routing or behaviour; only the presentational layer differs per design (a design preference exposed through a provider/hook, each design supplying presentational components or theme tokens behind one stable interface). The atlas component set must not clash with main's; both sets named clearly and catalogued. Follow the UI-change rules of design-system.md for anything touching the main design. Reuse the approved atlas work of the earlier change nowy-wyglad-ekranow (branches feat/nowy-wyglad-ekranow/1, /3, /4, /5; /2 unfinished). Scope of the atlas look: stage-1 groups only (Start i postęp, Graj, Sprawdź melodię, Dograj się, Razem, Dziennik, Aplikacja).

Increments: 1 = foundation (preference storage, provider/hook, switch interface, atlas shared set ported and scoped, selector in the profile, tests, e2e/screenshot checks for both designs at phone width); then parallel area increments stacked only on 1, file-disjoint (A2 start+journal+profile, A3 graj+melodia+snapshot, A4 dograj, A5 together+pwa). Cross-area e2e dependencies listed as contracts; env-overridable Playwright port/baseURL owned by increment 1; keep existing copy and test contracts. Screenshots per area at phone width for both designs, compared with the atlas, saved under the main checkout's .worktrees/_screenshots/wyglad-atlas-do-wyboru/ (not committed).
