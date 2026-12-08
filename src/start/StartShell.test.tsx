import 'fake-indexeddb/auto';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createIndexedDbPracticeStore } from '../practice/index.ts';
import { openDb } from '../storage/index.ts';
import type { PlaySessionStore } from '../played-minutes/index.ts';
import { StartScreen } from './StartScreen.tsx';
import { StartShell } from './StartShell.tsx';

vi.mock('../graj/GrajScreen.tsx', () => ({
  GrajScreen: ({ onBack }: { onBack: () => void }) => (
    <section>
      <h1>Ekran Graj</h1>
      <button type="button" onClick={onBack}>
        Wróć
      </button>
    </section>
  ),
}));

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

  it('treats an unknown hash as the start screen', () => {
    window.location.hash = '#nope';
    render(<StartShell practiceStore={practiceStore()} />);
    expect(screen.getByRole('button', { name: /Dograj się/ })).toBeInTheDocument();
  });
});

describe('start screen weekly report', () => {
  it('shows the report card below the entries and the log link, which stay in place', async () => {
    const store: PlaySessionStore = {
      save: vi.fn(),
      weekTotals: vi.fn(),
      previousSnapshotSession: vi.fn(),
      weekSessions: vi.fn((when: Date) =>
        Promise.resolve(
          when.getDate() === 2 // Wednesday 2026-12-02, inside the report week
            ? [
                {
                  id: 'a',
                  startedAt: '2026-12-02T10:00:00.000Z',
                  endedAt: '2026-12-02T10:20:00.000Z',
                  day: '2026-12-02',
                  playedMs: 600_000,
                  totalMs: 700_000,
                },
              ]
            : [],
        ),
      ),
    };
    render(<StartScreen onNavigate={vi.fn()} reportStore={store} now={() => new Date(2026, 11, 9, 12, 0)} />);
    const region = await screen.findByRole('region', { name: 'Raport tygodnia' });
    expect(region).toHaveTextContent('10 minut w 1 dniu');
    const link = screen.getByRole('link', { name: 'Dziennik ćwiczeń' });
    expect(screen.getByRole('button', { name: /^Graj/ })).toBeEnabled();
    expect(link.compareDocumentPosition(region) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
