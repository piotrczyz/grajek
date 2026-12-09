import type { ReactNode } from 'react';
import { atlasKicker, atlasMode, AtlasTopBar, KickerContext } from '../atlas/index.ts';
import type { Route } from '../start/route.ts';
import { useDesign } from './useDesign.ts';

interface DesignFrameProps {
  /** The class names of the poster `<main>` (it stays exactly as it was before the design switch). */
  posterClassName: string;
  route: Route;
  children: ReactNode;
}

/**
 * The app's one `<main>` per route, for both designs. Poster: the `<main>` it always was. Atlas: the
 * atlas frame with the top bar and the route kicker. The children keep their position in both, so
 * switching the design never remounts a screen.
 */
export function DesignFrame({ posterClassName, route, children }: DesignFrameProps) {
  const design = useDesign();
  const atlas = design === 'atlas';
  return (
    <main className={atlas ? 'atlas-frame' : posterClassName} data-atlas-mode={atlas ? atlasMode(route) : undefined}>
      {atlas ? <AtlasTopBar route={route} /> : null}
      <KickerContext.Provider value={atlas ? atlasKicker(route) : undefined}>{children}</KickerContext.Provider>
    </main>
  );
}
