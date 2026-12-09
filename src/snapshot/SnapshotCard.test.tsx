import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { described, snapshot } from './fixtures.ts';
import { SnapshotCard } from './SnapshotCard.tsx';
import type { Snapshot } from './types.ts';

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(navigator, 'wakeLock');
});

function renderCard(s: Snapshot, playedMs = 4 * 60_000) {
  render(<SnapshotCard snapshot={s} playedMs={playedMs} />);
  return screen.getByRole('region', { name: 'Migawka' });
}

describe('SnapshotCard', () => {
  it('shows every row of a described snapshot with the program note', () => {
    const card = renderCard(
      snapshot({
        notes: described({ scale: { tonic: 0, fit: 0.95 } }),
        change: { sinceStartedAt: 'x', playedMsDelta: 120_000, tempoDeltaBpm: 0, newPitchClasses: [], rangeDeltaSemitones: null },
        suggestion: { id: 'other-style' },
      }),
    );
    expect(within(card).getByText('Napisane przez program na Twoim telefonie')).toBeInTheDocument();
    for (const label of ['Zagrane', 'Tempo', 'Dźwięki', 'Skala', 'Co się zmieniło', 'Na następny raz']) {
      expect(within(card).getByText(label)).toBeInTheDocument();
    }
    expect(within(card).getByText('4 minuty')).toBeInTheDocument();
    expect(within(card).getByText('90 BPM')).toBeInTheDocument();
    expect(within(card).getByText(/najczęściej C, E, G/)).toBeInTheDocument();
    expect(within(card).getByText('C-dur (a-moll)')).toBeInTheDocument();
    expect(within(card).getByText(/Więcej grania o 2 minuty/)).toBeInTheDocument();
    expect(within(card).getByText(/innym stylu/)).toBeInTheDocument();
  });

  it('says the notes were not recognised for an uncertain snapshot, with no scale row', () => {
    const card = renderCard(
      snapshot({
        notes: { status: 'uncertain', reason: 'too-few-notes' },
        suggestion: { id: 'closer-to-phone' },
      }),
    );
    expect(within(card).getByText(/Nie rozpoznałem dźwięków wystarczająco pewnie/)).toBeInTheDocument();
    expect(within(card).queryByText('Skala')).not.toBeInTheDocument();
    expect(within(card).getByText(/bliżej instrumentu/)).toBeInTheDocument();
    expect(within(card).getByText('To pierwsza migawka')).toBeInTheDocument();
  });

  it('says only minutes and tempo are described for a minutes-only snapshot', () => {
    const card = renderCard(snapshot());
    expect(within(card).getByText('Dla tego instrumentu opisuję tylko minuty i tempo.')).toBeInTheDocument();
    expect(within(card).queryByText('Skala')).not.toBeInTheDocument();
  });

  it('is big, high-contrast and uncoloured: values 30 px, labels 20 px, white on the screen background', () => {
    const card = renderCard(snapshot());
    for (const dd of card.querySelectorAll('dd')) expect(dd.className).toContain('text-3xl');
    for (const dt of card.querySelectorAll('dt')) expect(dt.className).toContain('text-xl');
    expect(card.className).toContain('text-white');
    expect(card.className).not.toMatch(/(red|green|blue|amber|yellow|orange|rose|emerald)-\d/);
    expect(card.innerHTML).not.toMatch(/(red|green|amber|yellow|orange|rose|emerald)-\d/);
  });

  it('requests the screen wake lock while shown and releases it on unmount', async () => {
    const release = vi.fn(() => Promise.resolve());
    const request = vi.fn(() => Promise.resolve({ release }));
    Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true });
    const { unmount } = render(<SnapshotCard snapshot={snapshot()} playedMs={60_000} />);
    expect(request).toHaveBeenCalledWith('screen');
    await Promise.resolve();
    expect(release).not.toHaveBeenCalled();
    unmount();
    expect(release).toHaveBeenCalledTimes(1);
  });
});
