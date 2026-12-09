import type { ReactNode } from 'react';
import { ActionList, Art, Button, Notice, Row, RowList, Waveform } from '../../atlas/index.ts';
import {
  AGAIN,
  BASE_ROW,
  INSTRUMENT_ROW,
  LISTEN,
  SAVE_FAILED,
  SAVED,
  STOP_LISTENING,
  TOO_SHORT,
  takeLength,
} from '../copy.ts';
import type { Take } from '../take.ts';

interface TakeViewProps {
  result: 'saved' | 'too-short' | 'save-failed' | null | undefined;
  /** The finished take, when there is audio to listen to. */
  take: Take | null;
  baseTitle: string;
  playing: boolean;
  onListen: () => void;
  /** The share control of this take. */
  share: ReactNode;
  onAgain: () => void;
}

/** What follows a recording: the outcome, listening, sharing and recording again. */
export function TakeView({ result, take, baseTitle, playing, onListen, share, onAgain }: TakeViewProps) {
  return (
    <>
      <Notice live>
        {result === 'saved' ? SAVED : result === 'too-short' ? TOO_SHORT : null}
      </Notice>
      {result === 'save-failed' ? (
        <Notice role="alert" tone="warn">
          {SAVE_FAILED}
        </Notice>
      ) : null}
      {take ? (
        <>
          <Art kicker={take.instrument} value={takeLength(take.durationMs)}>
            <Waveform />
          </Art>
          <RowList>
            <Row label={INSTRUMENT_ROW} value={take.instrument} />
            <Row label={BASE_ROW} value={baseTitle} />
          </RowList>
        </>
      ) : null}
      <ActionList>
        {take ? <Button onClick={onListen}>{playing ? STOP_LISTENING : LISTEN}</Button> : null}
        {take ? share : null}
        <Button variant={take ? 'outline' : 'primary'} onClick={onAgain}>
          {AGAIN}
        </Button>
      </ActionList>
    </>
  );
}
