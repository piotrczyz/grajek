---
change_id: przelacznik-trybu-ciemnego
title: Add a dark mode toggle to the site header
status: archived
created: 2026-12-11
updated: 2026-12-11
archived_at: 2026-12-11T11:18:11Z
---

## Notes

https://github.com/piotrczyz/grajek/issues/64

Visitors browsing in the evening find the bright pages hard on the eyes. Add a sun/moon toggle to the header that switches between light and dark themes, follows the system setting by default and remembers the visitor's choice.

---
Opened by Koda from [RS-137](https://linear.app/rocksoft-cockpit/issue/RS-137/add-a-dark-mode-toggle-to-the-site-header) in Linear, at the request of Oskar Czyz.

Orchestrator notes: Areas: A1 Dark theme + header toggle (design tokens/theme layer in src/design, sun/moon toggle in the header, system-preference default via prefers-color-scheme, persisted choice; builds on none). AGENTS.md requires reading context/foundation/design-system.md before any UI change and noting the "Sprawdzenie przed oddaniem zmiany UI" result in the PR summary.
