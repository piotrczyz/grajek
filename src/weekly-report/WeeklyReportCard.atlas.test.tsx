import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DesignProvider } from '../design-choice/index.ts';
import type { PlaySession, PlaySessionStore } from '../played-minutes/playSessionStore.ts';
import { PROGRAM_NOTE } from '../snapshot/copy.ts';
import { WeeklyReportCard } from './WeeklyReportCard.tsx';

// Wednesday 2026-12-09: the report week is Mon 11-30 .. Sun 12-06.
const NOW = () => new Date(2026, 11, 9, 12, 0);

function play(day: string): PlaySession {
  return { id: day, startedAt: `${day}T10:00:00.000Z`, endedAt: `${day}T11:00:00.000Z`, day, playedMs: 600_000, totalMs: 700_000 };
}

function store(sessions: (monday: string) => PlaySession[]): PlaySessionStore & { weekSessions: ReturnType<typeof vi.fn> } {
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    save: vi.fn(),
    weekTotals: vi.fn(),
    previousSnapshotSession: vi.fn(),
    weekSessions: vi.fn((when: Date) => {
      const monday = new Date(when.getFullYear(), when.getMonth(), when.getDate() - ((when.getDay() + 6) % 7));
      return Promise.resolve(sessions(`${monday.getFullYear()}-${pad(monday.getMonth() + 1)}-${pad(monday.getDate())}`));
    }),
  } as never;
}

function renderAtlas(s: PlaySessionStore) {
  render(
    <DesignProvider initialDesign="atlas">
      <WeeklyReportCard store={s} now={NOW} />
    </DesignProvider>,
  );
}

describe('weekly report, atlas look', () => {
  it('keeps the region, the rows, the played days and the way back', async () => {
    renderAtlas(store((monday) => (monday === '2026-11-30' ? [play('2026-12-01'), play('2026-12-03')] : [])));
    const region = await screen.findByRole('region', { name: 'Raport tygodnia' });
    expect(region).toHaveTextContent(PROGRAM_NOTE);
    expect(region).toHaveTextContent('20 minut w 2 dniach');
    const days = screen.getByRole('list', { name: 'Dni w raportowanym tygodniu' });
    expect(days.querySelectorAll('[data-played="true"]')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Strona główna' })).toHaveAttribute('href', '#');
  });

  it('says so when there is nothing to report, and when the read fails', async () => {
    renderAtlas(store(() => []));
    expect(await screen.findByText('Brak zapisanych minut do podsumowania.')).toBeInTheDocument();
  });

  it('shows the failure as an alert and still offers the way back', async () => {
    const failing = store(() => []);
    failing.weekSessions.mockRejectedValue(new Error('no db'));
    renderAtlas(failing);
    expect(await screen.findByRole('alert')).toHaveTextContent('Nie udało się wczytać raportu tygodnia.');
    expect(screen.getByRole('link', { name: 'Strona główna' })).toBeInTheDocument();
  });

  it('shows a status while loading', () => {
    const waiting = store(() => []);
    waiting.weekSessions.mockReturnValue(new Promise(() => {}));
    renderAtlas(waiting);
    expect(screen.getByRole('status')).toHaveTextContent('Wczytuję raport');
  });
});
