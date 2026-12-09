import 'fake-indexeddb/auto';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createIndexedDbPracticeStore } from '../practice/index.ts';
import { openDb } from '../storage/index.ts';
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
  it('shows the three entries, only Dograj się disabled with "wkrótce", and the log link', () => {
    render(<StartShell practiceStore={practiceStore()} />);
    expect(screen.getByRole('heading', { name: 'Grajek' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Graj/ })).toBeEnabled();
    expect(screen.getByRole('button', { name: /Dograj się/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Razem/ })).toBeEnabled();
    expect(screen.getAllByText('wkrótce')).toHaveLength(1);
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
    expect(screen.getByRole('heading', { name: 'Grajek' })).toBeInTheDocument();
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
    expect(screen.getByRole('heading', { name: 'Grajek' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Strona główna' })).not.toBeInTheDocument();
  });

  it('treats an unknown hash as the start screen', () => {
    window.location.hash = '#nope';
    render(<StartShell practiceStore={practiceStore()} />);
    expect(screen.getByRole('button', { name: /Dograj się/ })).toBeInTheDocument();
  });
});
