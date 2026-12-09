import { useEffect, useState } from 'react';
import { createIndexedDbPlaySessionStore, type PlaySessionStore } from '../played-minutes/index.ts';
import type { WeekStripDay } from '../atlas/index.ts';
import { useDesign } from '../design-choice/index.ts';
import { WEEKDAY_LABELS, weekDays } from '../practice/week.ts';
import { WeekStaff } from '../start/WeekStaff.tsx';
import { buildWeeklyReport, reportWeeks, weekStartKey } from './buildWeeklyReport.ts';
import { TITLE, weeklyReportRows } from './copy.ts';
import type { WeeklyReport } from './types.ts';
import { WeeklyReportCardAtlas } from './WeeklyReportCard.atlas.tsx';

interface WeeklyReportCardProps {
  store?: PlaySessionStore;
  now?: () => Date;
}

type ReportState =
  | { kind: 'loading' | 'failed' }
  | { kind: 'ready'; report: WeeklyReport | null; days: string[]; playedDays: ReadonlySet<string> };

export function WeeklyReportCard({ store: injectedStore, now: injectedNow }: WeeklyReportCardProps = {}) {
  const design = useDesign();
  const [store] = useState(() => injectedStore ?? createIndexedDbPlaySessionStore());
  const [now] = useState(() => injectedNow ?? (() => new Date()));
  const [state, setState] = useState<ReportState>({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;
    const { week, before } = reportWeeks(now());
    Promise.all([store.weekSessions(week), store.weekSessions(before)]).then(
      ([weekSessions, beforeSessions]) => {
        if (cancelled) return;
        setState({
          kind: 'ready',
          report: buildWeeklyReport(weekSessions, beforeSessions, weekStartKey(week)),
          days: weekDays(week),
          playedDays: new Set(weekSessions.map((session) => session.day)),
        });
      },
      () => { if (!cancelled) setState({ kind: 'failed' }); },
    );
    return () => { cancelled = true; };
  }, [store, now]);

  const report = state.kind === 'ready' && state.report ? weeklyReportRows(state.report) : null;

  if (design === 'atlas') {
    const days: WeekStripDay[] =
      state.kind === 'ready'
        ? state.days.map((key, index) => ({
            key,
            label: WEEKDAY_LABELS[index].short,
            played: state.playedDays.has(key),
            name: `${WEEKDAY_LABELS[index].full}${state.playedDays.has(key) ? ' – z graniem' : ' – bez grania'}`,
          }))
        : [];
    return <WeeklyReportCardAtlas view={state.kind === 'ready' ? { kind: 'ready', report, days } : { kind: state.kind }} />;
  }

  return (
    <section aria-labelledby="report-title" className="poster-report">
      <header className="poster-screen-header">
        <a href="#" className="poster-back" aria-label="Strona główna">←</a>
        <h1 id="report-title">{TITLE}</h1>
      </header>
      {state.kind === 'loading' && <p role="status">Wczytuję raport…</p>}
      {state.kind === 'failed' && <p role="alert">Nie udało się wczytać raportu tygodnia.</p>}
      {state.kind === 'ready' && !report && <p className="poster-panel">Brak zapisanych minut do podsumowania.</p>}
      {state.kind === 'ready' && report && (
        <>
          <p className="poster-program-note">{report.dates} · {report.programNote}</p>
          {report.quiet && <p className="poster-panel">{report.quiet}</p>}
          <dl className="poster-summary">
            {report.rows.map((row, index) => (
              <div key={row.label} className={index === 0 ? 'poster-panel poster-summary-feature' : 'poster-panel'}>
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
                {index === 0 && <dd><WeekStaff days={state.days} musicDays={state.playedDays} /></dd>}
              </div>
            ))}
            {report.suggestion && (
              <div className="poster-panel poster-summary-suggestion">
                <dt>{report.suggestion.label}</dt>
                <dd>{report.suggestion.text}</dd>
              </div>
            )}
          </dl>
        </>
      )}
    </section>
  );
}
