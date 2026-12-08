// Hash routes of the app shell. Part of the main entry chunk, so it stays tiny
// and imports nothing (like `src/spike-nuty/route.ts`).

export type Route = 'start' | 'graj' | 'dziennik' | 'melodia';

/** `''` and any unknown hash are the start screen. */
export function parseRoute(hash: string): Route {
  switch (hash.replace(/^#/, '')) {
    case 'graj':
      return 'graj';
    case 'dziennik':
      return 'dziennik';
    case 'melodia':
      return 'melodia';
    default:
      return 'start';
  }
}

/** The hash that opens a route; the start screen has none. */
export function routeHash(route: Route): string {
  return route === 'start' ? '' : `#${route}`;
}
