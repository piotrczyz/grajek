import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DesignProvider, useSetDesign } from '../design-choice/index.ts';
import type { Instrument, ProfileStore } from '../profile/index.ts';
import { InstrumentsCard } from './InstrumentsCard.tsx';
import { instrumentStats } from './stats.ts';
import type { StatsStore } from './statsStore.ts';

const guitar: Instrument = { id: 'guitar', name: 'Gitara', createdAt: '2026-10-01T10:00:00.000Z' };

function Switch() {
  const setDesign = useSetDesign();
  return (
    <>
      <button type="button" onClick={() => setDesign('atlas')}>
        to-atlas
      </button>
      <button type="button" onClick={() => setDesign('poster')}>
        to-poster
      </button>
    </>
  );
}

describe('InstrumentsCard across a design switch', () => {
  it('keeps the chosen "Inny" and the typed name while the add form is open', async () => {
    const statsStore = { stats: vi.fn<StatsStore['stats']>(async (list) => instrumentStats(list, [])) };
    const profileStore = { load: vi.fn(), create: vi.fn(), addInstrument: vi.fn() } as unknown as ProfileStore;
    render(
      <DesignProvider initialDesign="poster">
        <Switch />
        <InstrumentsCard instruments={[guitar]} profileStore={profileStore} statsStore={statsStore} onAdded={() => {}} />
      </DesignProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Moje instrumenty' }));
    await screen.findByRole('list', { name: 'Moje instrumenty' });
    fireEvent.click(screen.getByRole('button', { name: 'Dodaj instrument' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Inny' }));
    fireEvent.change(screen.getByLabelText('Jak się nazywa ten instrument?'), { target: { value: 'Akordeon' } });

    for (const target of ['to-atlas', 'to-poster']) {
      fireEvent.click(screen.getByRole('button', { name: target }));
      expect(screen.getByRole('radio', { name: 'Inny' })).toHaveAttribute('aria-checked', 'true');
      expect(screen.getByLabelText('Jak się nazywa ten instrument?')).toHaveValue('Akordeon');
    }
  });
});
