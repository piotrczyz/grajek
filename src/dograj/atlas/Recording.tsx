import { Art, Button, Row, RowList, Waveform } from '../../atlas/index.ts';
import { BASE_ROW, FINISHING, INSTRUMENT_ROW, STOP_RECORDING, timerLabel } from '../copy.ts';

interface RecordingProps {
  instrument: string;
  baseTitle: string;
  phase: 'recording' | 'finishing';
  elapsedMs: number;
  onStop: () => void;
}

/** The take is being recorded (or written down): the timer, the base and the stop button. */
export function Recording({ instrument, baseTitle, phase, elapsedMs, onStop }: RecordingProps) {
  return (
    <>
      <Art
        role="status"
        kicker={instrument}
        value={phase === 'recording' ? <span data-testid="timer">{timerLabel(elapsedMs)}</span> : FINISHING}
      >
        <Waveform />
      </Art>
      <RowList>
        <Row label={INSTRUMENT_ROW} value={instrument} />
        <Row label={BASE_ROW} value={baseTitle} />
      </RowList>
      <Button onClick={onStop} disabled={phase === 'finishing'}>
        {STOP_RECORDING}
      </Button>
    </>
  );
}
