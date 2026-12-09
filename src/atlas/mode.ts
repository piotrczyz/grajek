import type { Route } from '../start/route.ts';

/** The four visual modes (groups) of the atlas design; `atlasMode` derives one from the route. */
export type AtlasMode = 'play' | 'along' | 'together' | 'journal';

export const ATLAS_MODE_LABEL: Record<AtlasMode, string> = {
  play: 'Graj',
  along: 'Dograj się',
  together: 'Razem',
  journal: 'Dziennik',
};

/** The group of a route: start, Graj and the melody check play; the journal, the profile and the weekly report are light. */
export function atlasMode(route: Route): AtlasMode {
  switch (route) {
    case 'dograj':
      return 'along';
    case 'razem':
      return 'together';
    case 'dziennik':
    case 'profil':
    case 'raport':
      return 'journal';
    default:
      return 'play';
  }
}
