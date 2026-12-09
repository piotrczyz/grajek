import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DesignProvider } from '../design-choice/index.ts';
import { described, snapshot } from './fixtures.ts';
import { SnapshotCard } from './SnapshotCard.tsx';

afterEach(cleanup);

describe('SnapshotCard in the atlas design', () => {
  it('shows the labelled values, the suggestion and the program note', () => {
    render(
      <DesignProvider initialDesign="atlas">
        <SnapshotCard snapshot={snapshot({ notes: described({ scale: { tonic: 0, fit: 0.95 } }), suggestion: { id: 'other-style' } })} playedMs={4 * 60_000} />
      </DesignProvider>,
    );
    const card = screen.getByRole('region', { name: 'Migawka' });
    expect(within(card).getByText('Napisane przez program na Twoim telefonie')).toBeInTheDocument();
    for (const label of ['Zagrane', 'Tempo', 'Dźwięki', 'Skala', 'Co się zmieniło', 'Na następny raz']) {
      expect(within(card).getByText(label)).toBeInTheDocument();
    }
    expect(within(card).getByText('4 minuty')).toBeInTheDocument();
    expect(within(card).getByText('C-dur (a-moll)')).toBeInTheDocument();
    expect(within(card).getByText('Tempo').tagName).toBe('DT');
  });
});
