/** The four visual modes of the app; the shell derives one from the route (`routeMode`). */
export type Mode = 'play' | 'along' | 'together' | 'journal';

export const MODE_LABEL: Record<Mode, string> = {
  play: 'Graj',
  along: 'Dograj się',
  together: 'Razem',
  journal: 'Dziennik',
};
