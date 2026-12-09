import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DesignProvider } from '../design-choice/index.ts';
import { InstrumentsCard } from '../instruments/InstrumentsCard.tsx';
import type { StatsStore } from '../instruments/statsStore.ts';
import { MonthCard } from '../month/MonthCard.tsx';
import type { MonthStore } from '../month/monthStore.ts';
import { PlayedMinutesCard } from '../played-minutes/PlayedMinutesCard.tsx';
import type { PlaySessionStore } from '../played-minutes/playSessionStore.ts';
import { PracticeTimeCard } from '../practice-time/PracticeTimeCard.tsx';
import { createIndexedDbPracticeTimeStore } from '../practice-time/practiceTimeStore.ts';
import { ReminderDays } from '../reminder/ReminderDays.tsx';
import { openDb } from '../storage/index.ts';
import { WeeklyGoalCard } from '../weekly-goal/WeeklyGoalCard.tsx';
import { createIndexedDbWeeklyGoalStore } from '../weekly-goal/weeklyGoalStore.ts';
import type { PracticeStore } from '../practice/practiceStore.ts';
import type { Instrument, ProfileStore } from './profileStore.ts';

const atlas = (ui: ReactNode) => render(<DesignProvider initialDesign="atlas">{ui}</DesignProvider>);
let counter = 0;
const unique = () => `grajek-atlas-cards-${Date.now()}-${(counter += 1)}`;
const NOW = new Date(2026, 9, 14, 10, 0); // Wednesday

const practiceStore: PracticeStore = {
  add: () => Promise.reject(new Error('not used')),
  listWeek: () => Promise.resolve([]),
  lastDuration: () => Promise.resolve(null),
  lastPractice: () => Promise.resolve(null),
};

describe('journal cards, atlas look', () => {
  it('weekly goal: the chooser keeps its radios and the progress its region', async () => {
    const store = createIndexedDbWeeklyGoalStore((onClose) => openDb({ name: unique(), onClose }), () => NOW);
    atlas(<WeeklyGoalCard musicDayCount={1} now={NOW} practiceStore={practiceStore} store={store} />);
    const three = await screen.findByRole('radio', { name: /^3 dni/ });
    expect(three).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(screen.getByRole('radio', { name: /^4 dni/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Ustaw cel' }));
    const region = await screen.findByRole('region', { name: 'Cel tygodnia' });
    expect(within(region).getByRole('status')).toHaveTextContent('1 z 4 dni');
    expect(within(region).getByRole('button', { name: 'Zmień' })).toBeInTheDocument();
  });

  it('month: the toggle opens the calendar with the played days marked', async () => {
    const store: MonthStore = {
      musicDaysInMonth: vi.fn(async () => new Set(['2026-10-01', '2026-10-14'])),
      lifetime: vi.fn(async () => ({ musicDays: 5, minutes: 150 })),
    };
    atlas(<MonthCard store={store} now={() => NOW} />);
    const toggle = screen.getByRole('button', { name: 'Mój miesiąc' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);
    const list = await screen.findByRole('list', { name: 'Ten miesiąc' });
    expect(within(list).getAllByRole('listitem').filter((li) => li.dataset.played === 'true')).toHaveLength(2);
    expect(screen.getByRole('heading', { level: 2, name: 'Październik 2026' })).toBeInTheDocument();
    expect(screen.getByText('Dni z muzyką w tym miesiącu: 2')).toBeInTheDocument();
  });

  it('played minutes: the region, the weekly totals and the test ids', async () => {
    const store = {
      save: vi.fn(),
      previousSnapshotSession: vi.fn(),
      weekSessions: vi.fn(),
      weekTotals: vi.fn(async () => ({ thisWeekMs: 600_000, lastWeekMs: 0 })),
    } as unknown as PlaySessionStore;
    atlas(<PlayedMinutesCard store={store} now={() => NOW} />);
    const region = await screen.findByRole('region', { name: 'Zagrane minuty' });
    expect(within(region).getByTestId('this-week')).toHaveTextContent('10');
    expect(within(region).getByTestId('last-week')).toBeInTheDocument();
    expect(within(region).getByRole('button', { name: 'Zacznij grać' })).toBeEnabled();
  });

  it('practice time: sets the time through the labelled fields', async () => {
    const store = createIndexedDbPracticeTimeStore((onClose) => openDb({ name: unique(), onClose }));
    atlas(<PracticeTimeCard store={store} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Ustal porę ćwiczeń' }));
    expect(screen.getByLabelText('O której ćwiczysz?')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Gdzie ćwiczysz?'), { target: { value: 'W salonie' } });
    fireEvent.click(screen.getByRole('button', { name: 'poniedziałek' }));
    expect(screen.getByLabelText('O której ćwiczysz – poniedziałek?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Zmień' })).toBeInTheDocument());
  });

  it('instruments: lists the instruments with totals behind the toggle', async () => {
    const instruments: Instrument[] = [{ id: 'a', name: 'Gitara' } as Instrument];
    const statsStore = {
      stats: vi.fn(async () => ({
        perInstrument: [{ instrument: instruments[0], musicDays: 2, minutes: 30 }],
        combined: { musicDays: 2, minutes: 30 },
      })),
    } as unknown as StatsStore;
    atlas(<InstrumentsCard instruments={instruments} profileStore={{} as ProfileStore} onAdded={() => {}} statsStore={statsStore} />);
    fireEvent.click(screen.getByRole('button', { name: 'Moje instrumenty' }));
    const list = await screen.findByRole('list', { name: 'Moje instrumenty' });
    expect(within(list).getByText('Gitara')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dodaj instrument' })).toBeInTheDocument();
  });

  it('reminder days: modes and weekdays are pressed buttons', async () => {
    const saveDays = vi.fn(async () => {});
    atlas(
      <ReminderDays
        loadDays={async () => ({ mode: 'all' })}
        saveDays={saveDays}
        loadPracticeTime={async () => null}
        sync={async () => {}}
      />,
    );
    const chosen = await screen.findByRole('button', { name: 'W wybrane dni' });
    expect(screen.getByRole('button', { name: 'Codziennie' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(chosen);
    expect(chosen).toHaveAttribute('aria-pressed', 'true');
    expect(await screen.findByRole('button', { name: 'Poniedziałek' })).toHaveAttribute('aria-pressed', 'true');
    expect(saveDays).toHaveBeenCalled();
  });
});
