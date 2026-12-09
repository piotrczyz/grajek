import { createContext } from 'react';
import type { Route } from '../start/route.ts';

/** The kicker `DesignFrame` hands down, so a ScreenHeader without its own `kicker` shows the route's. */
export const KickerContext = createContext<string | undefined>(undefined);

/** The group label above the title of a route's screens. */
export function atlasKicker(route: Route): string {
  switch (route) {
    case 'graj':
      return 'Graj';
    case 'melodia':
      return 'Sprawdź melodię';
    case 'dograj':
      return 'Dograj się';
    case 'razem':
      return 'Razem';
    case 'dziennik':
    case 'profil':
      return 'Dziennik';
    case 'raport':
      return 'Raport tygodnia';
    default:
      return 'Start i postęp';
  }
}
