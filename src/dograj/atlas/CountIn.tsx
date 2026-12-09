import { Art, Row, RowList } from '../../atlas/index.ts';
import { BASE_ROW, INSTRUMENT_ROW } from '../copy.ts';

interface CountInProps {
  instrument: string;
  baseTitle: string;
  /** The status line: preparing the backing or the count-in. */
  message: string;
}

/** The moment before the recording starts: the backing is prepared, then one bar of count-in. */
export function CountIn({ instrument, baseTitle, message }: CountInProps) {
  return (
    <>
      <Art role="status" kicker={instrument} value={message} />
      <RowList>
        <Row label={INSTRUMENT_ROW} value={instrument} />
        <Row label={BASE_ROW} value={baseTitle} />
      </RowList>
    </>
  );
}
