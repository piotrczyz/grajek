import { useEffect } from 'react';
import { pitchClassName } from '../graj/music/theory.ts';
import { LABEL_NOTES, snapshotRows } from './copy.ts';
import { keepScreenOn } from './keepScreenOn.ts';
import type { Snapshot } from './types.ts';

interface SnapshotCardProps {
  snapshot: Snapshot;
  playedMs: number;
}

/** A summary built from this session's measurements. */
export function SnapshotCard({ snapshot, playedMs }: SnapshotCardProps) {
  useEffect(() => keepScreenOn(), []);
  const { title, programNote, rows, suggestion } = snapshotRows(snapshot, playedMs);
  const notes = snapshot.notes.status === 'described' ? snapshot.notes.pitchClasses.slice(0, 5) : [];

  return (
    <section aria-labelledby="snapshot-title" className="poster-report">
      <h1 id="snapshot-title">{title}</h1>
      <p className="poster-program-note">{programNote}</p>
      <dl className="poster-summary">
        {rows.map((row, index) => (
          <div key={row.label} className={index === 0 ? 'poster-panel poster-summary-feature' : 'poster-panel'}>
            <dt>{row.label}</dt>
            {row.label === LABEL_NOTES && notes.length > 0 && (
              <dd aria-hidden="true" className="snapshot-notes">
                {notes.map(({ pc }) => <span key={pc}>{pitchClassName(pc)}</span>)}
              </dd>
            )}
            <dd>{row.value}</dd>
          </div>
        ))}
        <div className="poster-panel poster-summary-suggestion">
          <dt>{suggestion.label}</dt>
          <dd>{suggestion.text}</dd>
        </div>
      </dl>
    </section>
  );
}
