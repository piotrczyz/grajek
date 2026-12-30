import { describe, expect, it } from 'vitest';
import { parseRoute, routeHash } from './route.ts';

describe('parseRoute', () => {
  it.each([
    ['', 'start'],
    ['#', 'start'],
    ['#graj', 'graj'],
    ['#dograj', 'dograj'],
    ['#dziennik', 'dziennik'],
    ['#melodia', 'melodia'],
    ['#utwory', 'utwory'],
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
  });
});
