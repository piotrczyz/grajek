import 'fake-indexeddb/auto';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DesignProvider } from '../design-choice/index.ts';
import { StartScreen } from './StartScreen.tsx';

function renderAtlas(onNavigate = vi.fn()) {
  render(
    <DesignProvider initialDesign="atlas">
      <StartScreen onNavigate={onNavigate} />
    </DesignProvider>,
  );
  return onNavigate;
}

describe('start screen, atlas look', () => {
  it('keeps the entries and the links of the poster look under the atlas title', () => {
    const onNavigate = renderAtlas();
    expect(screen.getByRole('heading', { level: 1, name: 'Jak dziś gramy?' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Graj/ }));
    fireEvent.click(screen.getByRole('button', { name: /Dograj się/ }));
    fireEvent.click(screen.getByRole('button', { name: /Razem/ }));
    expect(onNavigate.mock.calls.map(([route]) => route)).toEqual(['graj', 'dograj', 'razem']);
    expect(screen.getByRole('link', { name: 'Dziennik ćwiczeń' })).toHaveAttribute('href', '#dziennik');
    expect(screen.getByRole('link', { name: 'Raport tygodnia' })).toHaveAttribute('href', '#raport');
  });

  it('shows this week as a list of seven days once the sessions are read', async () => {
    renderAtlas();
    const list = await screen.findByRole('list', { name: 'Dni w tygodniu' });
    expect(list.children).toHaveLength(7);
  });
});
