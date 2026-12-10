# Separate top gradient from headers and fix bottom spacing

<!-- AS-BUILT: reconstructed from PR/diff; not a forward plan -->

## Phase 1: As-built
- `src/index.css`: `#root` is `100dvh`, reserves safe-area-top + 12px padding and paints a subtle gradient (no blur) there; `:root:has(.note-spike)` sets white paper.
- `src/design/poster.css`: `.poster-app` top padding fixed 16px; bottom padding is 24px + safe-area-inset-bottom.
- `src/spike-nuty/SpikeScreen.tsx`: `note-spike` class; top padding 1rem; bottom padding 1rem + safe-area-inset-bottom.

## Increments
| Phases | Depends on | User-visible | Status | PR |
|---|---|---|---|---|
| 1 | - | yes | in-progress | 59 |

## Progress
<!-- AS-BUILT: criteria left unchecked — rs-impl_review verifies them against the diff. -->

### Phase 1: As-built
#### Automated
- [ ] 1.1 Production build passes
#### Manual
- [ ] 1.2 Headers clear of gradient at 350/390 px with 59/34 px insets
- [ ] 1.3 End of content reachable after scroll
- [ ] 1.4 Native iOS bar behavior checked on device
