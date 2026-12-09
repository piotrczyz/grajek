import { describe, expect, it } from 'vitest';
import {
  JOURNAL_SECTIONS,
  journalHash,
  journalSection,
  parseRoute,
  routeHash,
  routeKicker,
  routeMode,
  type Route,
} from './route.ts';

describe('parseRoute', () => {
  it.each([
    ['', 'start'],
    ['#', 'start'],
    ['#graj', 'graj'],
    ['#dograj', 'dograj'],
    ['#dziennik', 'dziennik'],
    ['#dziennik/miesiac', 'dziennik'],
    ['#dziennik/nope', 'dziennik'],
    ['#dziennik/', 'dziennik'],
    ['#dziennikx', 'start'],
    ['#tydzien', 'tydzien'],
    ['#tydzien/x', 'start'],
    ['#melodia', 'melodia'],
    ['#razem', 'razem'],
    ['#razem/K7QM', 'razem'],
    ['#razem/', 'razem'],
    ['#razemx', 'start'],
    ['#unknown', 'start'],
    ['#graj/extra', 'start'],
  ])('reads %j as %s', (hash, route) => {
    expect(parseRoute(hash)).toBe(route);
  });

  it('builds the hash back', () => {
    expect(routeHash('start')).toBe('');
    expect(routeHash('graj')).toBe('#graj');
    expect(routeHash('dograj')).toBe('#dograj');
    expect(routeHash('razem')).toBe('#razem');
    expect(parseRoute(routeHash('dziennik'))).toBe('dziennik');
    expect(routeHash('melodia')).toBe('#melodia');
    expect(parseRoute(routeHash('melodia'))).toBe('melodia');
    expect(routeHash('tydzien')).toBe('#tydzien');
    expect(parseRoute(routeHash('tydzien'))).toBe('tydzien');
  });
});

describe('journal sections', () => {
  it('reads every section slug', () => {
    for (const section of JOURNAL_SECTIONS) {
      expect(journalSection(`#dziennik/${section}`)).toBe(section);
      expect(journalSection(journalHash(section))).toBe(section);
    }
  });

  it('treats the hub, an unknown slug and other routes as no section', () => {
    expect(journalSection('#dziennik')).toBeNull();
    expect(journalSection('#dziennik/')).toBeNull();
    expect(journalSection('#dziennik/nope')).toBeNull();
    expect(journalSection('#graj')).toBeNull();
    expect(journalSection('')).toBeNull();
  });

  it('builds the hub and section hashes', () => {
    expect(journalHash(null)).toBe('#dziennik');
    expect(journalHash('miesiac')).toBe('#dziennik/miesiac');
    expect(JOURNAL_SECTIONS).toEqual(['miesiac', 'cel', 'pora', 'przypomnienia', 'instrumenty', 'minuty', 'odznaki', 'karta']);
  });
});

describe('routeMode and routeKicker', () => {
  it.each<[Route, string, string]>([
    ['start', 'play', 'Start i postęp'],
    ['graj', 'play', 'Graj'],
    ['melodia', 'play', 'Sprawdź melodię'],
    ['dograj', 'along', 'Dograj się'],
    ['razem', 'together', 'Razem'],
    ['dziennik', 'journal', 'Dziennik'],
    ['tydzien', 'journal', 'Start i postęp'],
  ])('%s is mode %s with kicker %s', (route, mode, kicker) => {
    expect(routeMode(route)).toBe(mode);
    expect(routeKicker(route)).toBe(kicker);
  });
});
