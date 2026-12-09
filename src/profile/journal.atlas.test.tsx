import 'fake-indexeddb/auto';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../App.tsx';
import { DesignProvider } from '../design-choice/index.ts';
import { openDb } from '../storage/index.ts';
import { createIndexedDbProfileStore } from './index.ts';

let counter = 0;
const storeOn = (name: string) => createIndexedDbProfileStore(() => openDb({ name }));
const uniqueName = () => `grajek-atlas-journal-${Date.now()}-${(counter += 1)}`;

function renderApp(design: 'poster' | 'atlas', store = storeOn(uniqueName()), onHome?: () => void) {
  render(
    <DesignProvider initialDesign={design}>
      <App store={store} onHome={onHome} />
    </DesignProvider>,
  );
}

describe('journal, atlas look', () => {
  it('creates a profile with the same label, radios and button as the poster look', async () => {
    renderApp('atlas');
    const name = await screen.findByLabelText('Jak masz na imię? Może być pseudonim.');
    expect(screen.getByRole('heading', { level: 1, name: 'Na czym grasz?' })).toBeInTheDocument();
    const done = screen.getByRole('button', { name: 'Gotowe' });
    expect(done).toBeDisabled();
    fireEvent.change(name, { target: { value: 'Ola' } });
    fireEvent.click(screen.getByRole('radio', { name: 'Gitara' }));
    expect(screen.getByRole('radio', { name: 'Gitara' })).toHaveAttribute('aria-checked', 'true');
    expect(done).toBeEnabled();
    fireEvent.click(screen.getByRole('radio', { name: 'Inny' }));
    expect(done).toBeDisabled();
    expect(screen.getByLabelText('Jaki to instrument?')).toBeInTheDocument();
  });

  it('shows the journal top, the log button and the week as in the poster look', async () => {
    const name = uniqueName();
    await storeOn(name).create({ name: 'Ola', instrumentName: 'Gitara' });
    renderApp('atlas', storeOn(name), () => {});
    expect(await screen.findByRole('heading', { level: 1, name: 'Dziennik' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Strona główna' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Zagrałem!' })).toBeInTheDocument();
    const week = screen.getByRole('list', { name: 'Ten tydzień' });
    expect(within(week).getAllByRole('listitem')).toHaveLength(7);
  });

  it('keeps the open log panel and the chosen minutes when the design is switched', async () => {
    const name = uniqueName();
    await storeOn(name).create({ name: 'Ola', instrumentName: 'Gitara' });
    renderApp('poster', storeOn(name));
    await screen.findByRole('heading', { level: 1, name: 'Dziennik' });
    fireEvent.click(screen.getByRole('button', { name: 'Zagrałem!' }));
    fireEvent.click(screen.getByRole('radio', { name: '60 min' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Atlas' }));

    expect(screen.getByRole('radio', { name: '60 min' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: '20 min' })).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('button', { name: 'Zapisz' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: 'Plakat' }));
    expect(screen.getByRole('radio', { name: '60 min' })).toHaveAttribute('aria-checked', 'true');
  });

  it('saves a practice from the atlas panel and confirms it', async () => {
    const name = uniqueName();
    await storeOn(name).create({ name: 'Ola', instrumentName: 'Gitara' });
    renderApp('atlas', storeOn(name));
    await screen.findByRole('heading', { level: 1, name: 'Dziennik' });
    fireEvent.click(screen.getByRole('button', { name: 'Zagrałem!' }));
    fireEvent.click(screen.getByRole('radio', { name: '60 min' }));
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }));
    expect(await screen.findByText('Super! Zapisane.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Zagrałem!' })).toBeInTheDocument();
  });
});
