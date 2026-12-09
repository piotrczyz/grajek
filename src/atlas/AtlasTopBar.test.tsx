import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Route } from '../start/route.ts';
import { ATLAS_MODE_LABEL, atlasKicker, atlasMode, AtlasTopBar, type AtlasMode } from './index.ts';

describe('AtlasTopBar', () => {
  it('shows the logo as text, not as a heading, and no control', () => {
    const { container } = render(<AtlasTopBar route="graj" />);
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(container).toHaveTextContent('/// Grajek');
  });

  it('labels the start route "Start" and the others by their group, as generated content', () => {
    const { container, rerender } = render(<AtlasTopBar route="start" />);
    expect(container.querySelector('[data-kicker="Start"]')).not.toBeNull();
    expect(container).not.toHaveTextContent('Start');
    rerender(<AtlasTopBar route="dograj" />);
    expect(container.querySelector('[data-kicker="Dograj się"]')).not.toBeNull();
  });
});

describe('atlasMode and atlasKicker', () => {
  it.each<[Route, AtlasMode, string]>([
    ['start', 'play', 'Start i postęp'],
    ['graj', 'play', 'Graj'],
    ['melodia', 'play', 'Sprawdź melodię'],
    ['dograj', 'along', 'Dograj się'],
    ['razem', 'together', 'Razem'],
    ['dziennik', 'journal', 'Dziennik'],
    ['profil', 'journal', 'Dziennik'],
    ['raport', 'journal', 'Raport tygodnia'],
  ])('%s is %s with the kicker "%s"', (route, mode, kicker) => {
    expect(atlasMode(route)).toBe(mode);
    expect(atlasKicker(route)).toBe(kicker);
  });

  it('names the four modes', () => {
    expect(Object.keys(ATLAS_MODE_LABEL).sort()).toEqual(['along', 'journal', 'play', 'together']);
  });
});
