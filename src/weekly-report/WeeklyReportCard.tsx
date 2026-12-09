import { useEffect, useState } from 'react';
import { createIndexedDbPlaySessionStore, type PlaySessionStore } from '../played-minutes/index.ts';
import { buildWeeklyReport, reportWeeks, weekStartKey } from './buildWeeklyReport.ts';
import { weeklyReportRows } from './copy.ts';
import type { WeeklyReport } from './types.ts';

interface WeeklyReportCardProps {
  store?: PlaySessionStore;
  now?: () => Date;
}

/**
 * The weekly report under the start screen entries: what was played in the
 * Monday-to-Sunday week before this one, set against the week before that.
 * White on the dark blue of the screen, labels at 20 px and values at 24 px;
 * text only, nothing is coloured to mean something and nothing grades the
 * playing. Nothing is shown while loading, when the read fails, or when there
 * is no report. The store is read once, on mount.
 */
export function WeeklyReportCard({ store: injectedStore, now: injectedNow }: WeeklyReportCardProps = {}) {
  const [store] = useState(() => injectedStore ?? createIndexedDbPlaySessionStore());
  const [now] = useState(() => injectedNow ?? (() => new Date()));
  const [report, setReport] = useState<WeeklyReport | null>(null);

  useEffect(() => {
    let cancelled = false;
    const { week, before } = reportWeeks(now());
    Promise.all([store.weekSessions(week), store.weekSessions(before)]).then(
      ([weekSessions, beforeSessions]) => {
        if (!cancelled) setReport(buildWeeklyReport(weekSessions, beforeSessions, weekStartKey(week)));
      },
      () => {
        // The start screen stays as it is; no report is better than a broken one.
      },
    );
    return () => {
      cancelled = true;
    };
  }, [store, now]);

  if (!report) return null;
  const { title, dates, programNote, quiet, rows, suggestion } = weeklyReportRows(report);
  const list = suggestion ? [...rows, { label: suggestion.label, value: suggestion.text }] : rows;

  return (
    <section
      role="region"
      aria-label={title}
      className="flex w-full flex-col gap-3 rounded-2xl border-2 border-white/40 bg-white/10 p-4 text-left text-white"
    >
      <h2 className="text-3xl font-extrabold">{title}</h2>
      <p className="text-xl font-semibold">{dates}</p>
      <p className="text-xl">{programNote}</p>
      {quiet ? <p className="text-2xl font-bold">{quiet}</p> : null}
      {list.length > 0 ? (
        <dl className="flex flex-col gap-3">
          {list.map((row) => (
            <div key={row.label} className="flex flex-col">
              <dt className="text-xl font-semibold">{row.label}</dt>
              <dd className="text-2xl font-bold">{row.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </section>
  );
}
