import 'fake-indexeddb/auto';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createIndexedDbPracticeStore } from '../practice/index.ts';
import { openDb } from '../storage/index.ts';
import type { PlaySessionStore } from '../played-minutes/index.ts';
import { LOG_LINK } from './copy.ts';
import { StartScreen } from './StartScreen.tsx';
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
vi.mock('../dograj/DograjScreen.tsx', () => ({
  DograjScreen: ({ onBack }: { onBack: () => void }) => (
    <section>
      <h1>Ekran Dograj</h1>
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

vi.mock('../together/TogetherScreen.tsx', () => ({
  TogetherScreen: ({ onBack, initialCode }: { onBack: () => void; initialCode?: string | null }) => (
    <section>
      <h1>Ekran Razem</h1>
      <p data-testid="initial-code">{initialCode ?? 'brak'}</p>
      <button type="button" onClick={onBack}>
        Wróć
      </button>
    </section>
  ),
}));

describe('start screen', () => {
  it('shows the three entries, all enabled with no "wkrótce", and the log link', () => {
    render(<StartShell practiceStore={practiceStore()} />);
    expect(screen.getByRole('link', { name: LOG_LINK })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Graj/ })).toBeEnabled();
    expect(screen.getByRole('button', { name: /Dograj się/ })).toBeEnabled();
    expect(screen.getByRole('button', { name: /Razem/ })).toBeEnabled();
    expect(screen.queryAllByText('wkrótce')).toHaveLength(0);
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
    expect(screen.getByRole('link', { name: LOG_LINK })).toBeInTheDocument();
  });
});

describe('Dograj się entry', () => {
  it('opens Dograj się from the entry and comes back', () => {
    render(<StartShell practiceStore={practiceStore()} />);
    fireEvent.click(screen.getByRole('button', { name: /Dograj się/ }));
    expect(window.location.hash).toBe('#dograj');
    goTo('#dograj');
    expect(screen.getByRole('heading', { name: 'Ekran Dograj' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Wróć' }));
    goTo('');
    expect(screen.getByRole('link', { name: LOG_LINK })).toBeInTheDocument();
  });

  it('opens on #dograj (reload keeps the view)', () => {
    window.location.hash = '#dograj';
    render(<StartShell practiceStore={practiceStore()} />);
    expect(screen.getByRole('heading', { name: 'Ekran Dograj' })).toBeInTheDocument();
  });
});

describe('Razem', () => {
  it('opens Together from the entry and comes back', () => {
    render(<StartShell practiceStore={practiceStore()} />);
    fireEvent.click(screen.getByRole('button', { name: /Razem/ }));
    expect(window.location.hash).toBe('#razem');
    goTo('#razem');
    expect(screen.getByRole('heading', { name: 'Ekran Razem' })).toBeInTheDocument();
    expect(screen.getByTestId('initial-code')).toHaveTextContent('brak');
    fireEvent.click(screen.getByRole('button', { name: 'Wróć' }));
    goTo('');
    expect(screen.getByRole('link', { name: LOG_LINK })).toBeInTheDocument();
  });

  it('opens a room link with the code reaching the screen', () => {
    window.location.hash = '#razem/K7QM';
    render(<StartShell practiceStore={practiceStore()} />);
    expect(screen.getByRole('heading', { name: 'Ekran Razem' })).toBeInTheDocument();
    expect(screen.getByTestId('initial-code')).toHaveTextContent('K7QM');
  });

  it('still renders Together with no code when the room link is malformed', () => {
    window.location.hash = '#razem/%zz';
    render(<StartShell practiceStore={practiceStore()} />);
    expect(screen.getByRole('heading', { name: 'Ekran Razem' })).toBeInTheDocument();
    expect(screen.getByTestId('initial-code')).toHaveTextContent('brak');
  });

  it('hands a code to Together that was opened after the shell was already on Together', () => {
    window.location.hash = '#razem';
    render(<StartShell practiceStore={practiceStore()} />);
    goTo('#razem/ABCD');
    expect(screen.getByTestId('initial-code')).toHaveTextContent('ABCD');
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
    expect(screen.getByRole('link', { name: LOG_LINK })).toBeInTheDocument();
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
    expect(screen.queryAllByText('wkrótce')).toHaveLength(0);
  });

  it('treats an unknown hash as the start screen', () => {
    window.location.hash = '#nope';
    render(<StartShell practiceStore={practiceStore()} />);
    expect(screen.getByRole('button', { name: /Dograj się/ })).toBeInTheDocument();
  });
});

describe('app frame', () => {
  const frame = () => document.querySelector('[data-mode]');

  it.each([
    ['', 'play'],
    ['#graj', 'play'],
    ['#melodia', 'play'],
    ['#dograj', 'along'],
    ['#razem', 'together'],
    ['#dziennik', 'journal'],
    ['#dziennik/miesiac', 'journal'],
    ['#tydzien', 'journal'],
  ])('puts %j in the %s mode inside one main landmark', async (hash, mode) => {
    window.location.hash = hash;
    render(<StartShell practiceStore={practiceStore()} />);
    await screen.findByRole('main');
    expect(frame()).toHaveAttribute('data-mode', mode);
    expect(screen.getAllByRole('main')).toHaveLength(1);
  });

  it('has the home button on every route but the start screen', () => {
    render(<StartShell practiceStore={practiceStore()} />);
    expect(screen.queryByRole('button', { name: 'Strona główna' })).not.toBeInTheDocument();
    for (const hash of ['#graj', '#dograj', '#razem', '#dziennik', '#tydzien']) {
      goTo(hash);
      expect(screen.getByRole('button', { name: 'Strona główna' })).toBeInTheDocument();
    }
  });

  it('shows the weekly report on #tydzien and leaves the start link to the journal', async () => {
    window.location.hash = '#tydzien';
    render(<StartShell practiceStore={practiceStore()} />);
    await screen.findByRole('button', { name: 'Strona główna' });
    expect(screen.queryByRole('button', { name: /^Graj/ })).not.toBeInTheDocument();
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
