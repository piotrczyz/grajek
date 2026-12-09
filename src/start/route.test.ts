import { describe, expect, it } from 'vitest';
import { parseRoute, routeHash } from './route.ts';

describe('parseRoute', () => {
  it.each([
    ['', 'start'],
    ['#', 'start'],
    ['#graj', 'graj'],
    ['#dziennik', 'dziennik'],
    ['#tetris', 'tetris'],
    ['#tetris/x', 'start'],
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
    expect(routeHash('razem')).toBe('#razem');
    expect(routeHash('tetris')).toBe('#tetris');
    expect(parseRoute(routeHash('dziennik'))).toBe('dziennik');
  });
});
