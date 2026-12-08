import 'fake-indexeddb/auto';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createIndexedDbPracticeStore } from '../practice/index.ts';
import { openDb } from '../storage/index.ts';
import { StartShell } from './StartShell.tsx';

vi.mock('../graj/GrajScreen.tsx', () => ({
  GrajScreen: ({ onBack, onCheckMelody }: { onBack: () => void; onCheckMelody?: () => void }) => (
    <section>
      <h1>Ekran Graj</h1>
      <button type="button" onClick={onBack}>
        Wróć
      </button>
      {onCheckMelody && (
        <button type="button" onClick={onCheckMelody}>
          Sprawdź melodię
        </button>
      )}
    </section>
  ),
}));

vi.mock('../melodia/lazy.ts', async () => {
  const { lazy } = await import('react');
  return {
    LazyMelodyCheckScreen: lazy(() =>
      Promise.resolve({
        default: ({ onBack }: { onBack: () => void }) => (
          <section>
            <h1>Ekran melodii</h1>
            <button type="button" onClick={onBack}>
              Wróć
            </button>
          </section>
        ),
      }),
    ),
  };
});

let counter = 0;
const practiceStore = () =>
  createIndexedDbPracticeStore(() => openDb({ name: `grajek-shell-test-${Date.now()}-${(counter += 1)}` }));

function goTo(hash: string) {
  act(() => {
    window.location.hash = hash;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
}

beforeEach(() => {
  window.location.hash = '';
});
afterEach(() => {
  window.location.hash = '';
});

describe('start screen', () => {
  it('shows the three entries, two of them disabled with "wkrótce", and the log link', () => {
    render(<StartShell practiceStore={practiceStore()} />);
    expect(screen.getByRole('heading', { name: 'Grajek' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Graj/ })).toBeEnabled();
    expect(screen.getByRole('button', { name: /Dograj się/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Razem/ })).toBeDisabled();
    expect(screen.getAllByText('wkrótce')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Dziennik ćwiczeń' })).toHaveAttribute('href', '#dziennik');
  });

  it('opens Graj from the entry and comes back', () => {
    render(<StartShell practiceStore={practiceStore()} />);
    fireEvent.click(screen.getByRole('button', { name: /^Graj/ }));
    expect(window.location.hash).toBe('#graj');
    goTo('#graj');
    expect(screen.getByRole('heading', { name: 'Ekran Graj' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Wróć' }));
    goTo('');
    expect(screen.getByRole('heading', { name: 'Grajek' })).toBeInTheDocument();
  });
});

describe('routing', () => {
  it('opens on the hash it was loaded with (reload keeps the view)', () => {
    window.location.hash = '#graj';
    render(<StartShell practiceStore={practiceStore()} />);
    expect(screen.getByRole('heading', { name: 'Ekran Graj' })).toBeInTheDocument();
  });

  it('shows the practice log with a "Strona główna" button that leads back to the start screen', async () => {
    window.location.hash = '#dziennik';
    render(<StartShell practiceStore={practiceStore()} />);
    const home = await screen.findByRole('button', { name: 'Strona główna' });
    fireEvent.click(home);
    expect(window.location.hash).toBe('');
    goTo('');
    expect(screen.getByRole('heading', { name: 'Grajek' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Strona główna' })).not.toBeInTheDocument();
  });

  it('opens the melody check from Graj and goes back to Graj', async () => {
    window.location.hash = '#graj';
    render(<StartShell practiceStore={practiceStore()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Sprawdź melodię' }));
    expect(window.location.hash).toBe('#melodia');
    goTo('#melodia');
    expect(await screen.findByRole('heading', { name: 'Ekran melodii' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Wróć' }));
    expect(window.location.hash).toBe('#graj');
    goTo('#graj');
    expect(screen.getByRole('heading', { name: 'Ekran Graj' })).toBeInTheDocument();
  });

  it('opens the melody check on reload, and the start screen keeps its three entries', async () => {
    window.location.hash = '#melodia';
    const { unmount } = render(<StartShell practiceStore={practiceStore()} />);
    expect(await screen.findByRole('heading', { name: 'Ekran melodii' })).toBeInTheDocument();
    unmount();
    window.location.hash = '';
    render(<StartShell practiceStore={practiceStore()} />);
    expect(screen.queryByRole('button', { name: /melodi/i })).not.toBeInTheDocument();
    expect(screen.getAllByText('wkrótce')).toHaveLength(2);
  });

  it('treats an unknown hash as the start screen', () => {
    window.location.hash = '#nope';
    render(<StartShell practiceStore={practiceStore()} />);
    expect(screen.getByRole('button', { name: /Dograj się/ })).toBeInTheDocument();
  });
});
