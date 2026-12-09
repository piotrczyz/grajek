// Hash routes of the app shell. Part of the main entry chunk, so it stays tiny
// and imports nothing but types (like `src/spike-nuty/route.ts`).
import type { Mode } from '../ui/mode.ts';

export type Route = 'start' | 'graj' | 'dograj' | 'razem' | 'dziennik' | 'melodia' | 'tydzien';

/** The sub-views of the journal: `#dziennik/<section>`. No section is the hub. */
export const JOURNAL_SECTIONS = [
  'miesiac',
  'cel',
  'pora',
  'przypomnienia',
  'instrumenty',
  'minuty',
  'odznaki',
  'karta',
] as const;

export type JournalSection = (typeof JOURNAL_SECTIONS)[number];

/** `''` and any unknown hash are the start screen. */
export function parseRoute(hash: string): Route {
  const name = hash.replace(/^#/, '');
  // `#razem/<code>` is a room link: the code is read by the Together screen.
  if (name === 'razem' || name.startsWith('razem/')) return 'razem';
  // `#dziennik/<section>` is a journal sub-view: the section is read by `journalSection`.
  if (name === 'dziennik' || name.startsWith('dziennik/')) return 'dziennik';
  switch (name) {
    case 'graj':
      return 'graj';
    case 'dograj':
      return 'dograj';
    case 'melodia':
      return 'melodia';
    case 'tydzien':
      return 'tydzien';
    default:
      return 'start';
  }
}

/** The hash that opens a route; the start screen has none. */
export function routeHash(route: Route): string {
  return route === 'start' ? '' : `#${route}`;
}

/** The journal section a hash names; an unknown or missing slug is `null` (the hub). */
export function journalSection(hash: string): JournalSection | null {
  const name = hash.replace(/^#/, '');
  if (!name.startsWith('dziennik/')) return null;
  const slug = name.slice('dziennik/'.length);
  return (JOURNAL_SECTIONS as readonly string[]).includes(slug) ? (slug as JournalSection) : null;
}

/** The hash of the journal hub (`null`) or of one of its sections. */
export function journalHash(section: JournalSection | null): string {
  return section === null ? '#dziennik' : `#dziennik/${section}`;
}

/** The visual mode of a route: start, Graj and the melody check play; the journal and the weekly report are light. */
export function routeMode(route: Route): Mode {
  switch (route) {
    case 'dograj':
      return 'along';
    case 'razem':
      return 'together';
    case 'dziennik':
    case 'tydzien':
      return 'journal';
    default:
      return 'play';
  }
}

/** The group label above the title of a route's screens. */
export function routeKicker(route: Route): string {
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
      return 'Dziennik';
    default:
      return 'Start i postęp';
  }
}
