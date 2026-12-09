import { Button, Lead, Notice, Row, RowList, ScreenHeader } from '../atlas/index.ts';
import { HEARD, LAST_WEEK, liveTimes, SAVE_AGAIN, START, STARTING, STOP, THIS_WEEK, TITLE, WAITING } from './copy.ts';

interface PlayedMinutesAtlasProps {
  thisWeek: string;
  lastWeek: string;
  phase: 'idle' | 'starting' | 'listening';
  /** While listening: what the microphone hears and the times. */
  live: { playing: boolean; playedMs: number; elapsedMs: number } | null;
  /** The one message under the controls, already worded; `kind` picks the live-region role. */
  message: { kind: 'alert' | 'status'; text: string } | null;
  /** Present when saving failed: the "save again" action. */
  onSaveAgain?: () => void;
  onStart: () => void;
  onStop: () => void;
}

/** Atlas `micMinutes`: this and last week's minutes and the start/stop control. Stateless. */
export function PlayedMinutesAtlas({ thisWeek, lastWeek, phase, live, message, onSaveAgain, onStart, onStop }: PlayedMinutesAtlasProps) {
  return (
    <section aria-labelledby="played-minutes-title">
      <ScreenHeader id="played-minutes-title" level={2} kicker="" title={TITLE} />
      <RowList>
        <Row label={THIS_WEEK} value={thisWeek} valueTestId="this-week" />
        <Row label={LAST_WEEK} value={lastWeek} valueTestId="last-week" />
      </RowList>
      {phase === 'listening' ? (
        <>
          <Notice>{live?.playing ? HEARD : WAITING}</Notice>
          <Lead>{liveTimes(live?.playedMs ?? 0, live?.elapsedMs ?? 0)}</Lead>
          <Button onClick={onStop}>{STOP}</Button>
        </>
      ) : (
        <Button onClick={onStart} disabled={phase === 'starting'}>
          {phase === 'starting' ? STARTING : START}
        </Button>
      )}
      {message ? (
        <Notice role={message.kind === 'alert' ? 'alert' : 'status'} tone={message.kind === 'alert' ? 'warn' : 'info'}>
          {message.text}
        </Notice>
      ) : null}
      {onSaveAgain ? (
        <Button variant="outline" onClick={onSaveAgain}>
          {SAVE_AGAIN}
        </Button>
      ) : null}
    </section>
  );
}
