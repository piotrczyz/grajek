// The lazy entry of the melody check: only the dynamic import lives here, so
// VexFlow and pitchy stay out of the main entry chunk.
import { lazy } from 'react';

export const LazyMelodyCheckScreen = lazy(() => import('./MelodyCheckScreen.tsx'));
