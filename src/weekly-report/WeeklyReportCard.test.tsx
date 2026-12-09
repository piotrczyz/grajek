import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PlaySession, PlaySessionStore } from '../played-minutes/playSessionStore.ts';
import { PROGRAM_NOTE } from '../snapshot/copy.ts';
import { snapshot } from '../snapshot/fixtures.ts';
import { WeeklyReportCard } from './WeeklyReportCard.tsx';

// Wednesday 2026-12-09: the report week is Mon 11-30 .. Sun 12-06, the one before 11-23 .. 11-29.
const NOW = () => new Date(2026, 11, 9, 12, 0);

function play(day: string, over: Partial<PlaySession> = {}): PlaySession {
  return {
    id: day + Math.random(),
    startedAt: `${day}T10:00:00.000Z`,
    endedAt: `${day}T11:00:00.000Z`,
    day,
    playedMs: 600_000,
    totalMs: 700_000,
    ...over,
  };
}

type FakeStore = PlaySessionStore & { weekSessions: ReturnType<typeof vi.fn> };

/** Answers by the Monday of the requested week, `YYYY-MM-DD`. */
function fakeStore(byMonday: Record<string, PlaySession[]>): FakeStore {
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    save: vi.fn(),
    weekTotals: vi.fn(),
    previousSnapshotSession: vi.fn(),
    weekSessions: vi.fn((when: Date) => {
      const monday = new Date(when.getFullYear(), when.getMonth(), when.getDate() - ((when.getDay() + 6) % 7));
      const key = `${monday.getFullYear()}-${pad(monday.getMonth() + 1)}-${pad(monday.getDate())}`;
      return Promise.resolve(byMonday[key] ?? []);
    }),
  } as unknown as FakeStore;
}
const THIS = '2026-11-30';
const BEFORE = '2026-11-23';

describe('WeeklyReportCard', () => {
  it('shows the report of the week before with the program note and its rows', async () => {
    const store = fakeStore({
      [THIS]: [play('2026-12-01', { instrument: 'Gitara', snapshot: snapshot() }), play('2026-12-03')],
      [BEFORE]: [play('2026-11-24', { playedMs: 60_000, totalMs: 100_000 })],
    });
    render(<WeeklyReportCard store={store} now={NOW} />);
    const region = await screen.findByRole('region', { name: 'Raport tygodnia' });
    expect(region).toHaveTextContent('30 listopada – 6 grudnia');
    expect(region).toHaveTextContent(PROGRAM_NOTE);
    expect(region).toHaveTextContent('Zagrane');
    expect(region).toHaveTextContent('20 minut w 2 dniach');
    expect(region).toHaveTextContent('Tempo');
    expect(region).toHaveTextContent('Co się zmieniło');
    expect(region).toHaveTextContent('Na następny tydzień');
    expect(store.weekSessions).toHaveBeenCalledTimes(2);
  });

  it('shows one neutral sentence for a quiet week', async () => {
    render(<WeeklyReportCard store={fakeStore({ [BEFORE]: [play('2026-11-24')] })} now={NOW} />);
    const region = await screen.findByRole('region', { name: 'Raport tygodnia' });
    expect(region).toHaveTextContent('W zeszłym tygodniu nie było grania. Podkład czeka, kiedy zechcesz.');
    expect(region).toHaveTextContent(PROGRAM_NOTE);
    expect(screen.queryByText('Zagrane')).not.toBeInTheDocument();
  });

  it('shows nothing when there is no report', async () => {
    const store = fakeStore({});
    const { container } = render(<WeeklyReportCard store={store} now={NOW} />);
    await waitFor(() => expect(store.weekSessions).toHaveBeenCalledTimes(2));
    await Promise.resolve();
    expect(container).toBeEmptyDOMElement();
  });

  it('shows nothing when the read fails', async () => {
    const store = fakeStore({});
    store.weekSessions.mockRejectedValue(new Error('no db'));
    const { container } = render(<WeeklyReportCard store={store} now={NOW} />);
    await waitFor(() => expect(store.weekSessions).toHaveBeenCalled());
    await Promise.resolve();
    expect(container).toBeEmptyDOMElement();
  });

  it('shows nothing while loading', () => {
    const store = fakeStore({});
    store.weekSessions.mockReturnValue(new Promise(() => {}));
    const { container } = render(<WeeklyReportCard store={store} now={NOW} />);
    expect(container).toBeEmptyDOMElement();
  });
});
