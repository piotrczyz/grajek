import { useEffect } from 'react';
import { snapshotRows } from './copy.ts';
import { keepScreenOn } from './keepScreenOn.ts';
import type { Snapshot } from './types.ts';

interface SnapshotCardProps {
  snapshot: Snapshot;
  playedMs: number;
}

/**
 * The snapshot after a Graj session, readable from a music stand: labels at
 * 20 px, values at 30 px, white on the screen's dark blue. Text only: nothing
 * is coloured to mean something and no sentence grades the playing. The screen
 * stays awake while the card is shown.
 */
export function SnapshotCard({ snapshot, playedMs }: SnapshotCardProps) {
  useEffect(() => keepScreenOn(), []);
  const { title, programNote, rows, suggestion } = snapshotRows(snapshot, playedMs);

  return (
    <section
      role="region"
      aria-label={title}
      className="flex w-full flex-col gap-3 rounded-2xl border-2 border-white/40 bg-white/10 p-4 text-left text-white"
    >
      <h2 className="text-3xl font-extrabold">{title}</h2>
      <p className="text-xl">{programNote}</p>
      <dl className="flex flex-col gap-3">
        {[...rows, { label: suggestion.label, value: suggestion.text }].map((row) => (
          <div key={row.label} className="flex flex-col">
            <dt className="text-xl font-semibold">{row.label}</dt>
            <dd className="text-3xl font-extrabold">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
