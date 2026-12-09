// Hash routes of the app shell. Part of the main entry chunk, so it stays tiny
// and imports nothing (like `src/spike-nuty/route.ts`).

export type Route = 'start' | 'graj' | 'razem' | 'tetris' | 'dziennik';

/** `''` and any unknown hash are the start screen. */
export function parseRoute(hash: string): Route {
  const name = hash.replace(/^#/, '');
  // `#razem/<code>` is a room link: the code is read by the Together screen.
  if (name === 'razem' || name.startsWith('razem/')) return 'razem';
  switch (name) {
    case 'graj':
      return 'graj';
    case 'tetris':
      return 'tetris';
    case 'dziennik':
      return 'dziennik';
    default:
      return 'start';
  }
}

/** The hash that opens a route; the start screen has none. */
export function routeHash(route: Route): string {
  return route === 'start' ? '' : `#${route}`;
}
