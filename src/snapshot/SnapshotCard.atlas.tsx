import { Art, Lead, Row, RowList, ScreenHeader } from '../atlas/index.ts';
import type { SnapshotRows } from './copy.ts';

interface SnapshotAtlasProps {
  rows: SnapshotRows;
}

/** The atlas view of the snapshot: the played time as the art, the other values as rows, the suggestion last. */
export function SnapshotAtlasView({ rows: { title, programNote, rows, suggestion } }: SnapshotAtlasProps) {
  const [feature, ...rest] = rows;
  return (
    <section aria-labelledby="snapshot-title">
      <ScreenHeader id="snapshot-title" title={title} />
      {feature && <Art kicker={feature.label} value={feature.value} />}
      <RowList>
        {rest.map((row) => (
          <Row key={row.label} label={row.label} value={row.value} />
        ))}
      </RowList>
      <ScreenHeader level={2} kicker="" title={suggestion.label} />
      <Lead>{suggestion.text}</Lead>
      <Lead>{programNote}</Lead>
    </section>
  );
}
