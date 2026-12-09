import { useCallback, useEffect, useRef, useState } from 'react';
import { useDesign } from '../design-choice/index.ts';
import { useUnsavedWork } from '../pwa/index.ts';
import { PlayedMinutesAtlas } from './PlayedMinutesCard.atlas.tsx';
import {
  HEARD,
  liveTimes,
  MIC_MESSAGES,
  NO_PLAYING,
  playedLabel,
  SAVE_AGAIN,
  SAVE_FAILED,
  savedMessage,
  START,
  STARTING,
  STOP,
  THIS_WEEK,
  TITLE,
  LAST_WEEK,
  WAITING,
} from './copy.ts';
import {
  MicError,
  startListening,
  type FinishedSession,
  type Listening,
  type ListeningState,
} from './listener.ts';
import {
  createIndexedDbPlaySessionStore,
  type PlaySession,
  type PlaySessionStore,
  type WeekTotals,
} from './playSessionStore.ts';

interface PlayedMinutesCardProps {
  store?: PlaySessionStore;
  start?: typeof startListening;
  now?: () => Date;
}

type Phase = 'idle' | 'starting' | 'listening';

type Message =
  | { kind: 'mic-error'; mic: keyof typeof MIC_MESSAGES }
  | { kind: 'no-playing' }
  | { kind: 'saved'; playedMs: number }
  | { kind: 'save-failed'; record: PlaySession };

const primaryButton =
  'min-h-14 rounded-2xl bg-poster-yellow px-6 text-2xl font-extrabold text-poster-on-paper disabled:opacity-40';

/** The "Zagrane minuty" card: weekly totals from the microphone and a start/stop control. */
export function PlayedMinutesCard({
  store: injected,
  start = startListening,
  now: injectedNow,
}: PlayedMinutesCardProps = {}) {
  const design = useDesign();
  const [store] = useState(() => injected ?? createIndexedDbPlaySessionStore());
  const [now] = useState(() => injectedNow ?? (() => new Date()));
  const [totals, setTotals] = useState<WeekTotals | null | 'failed'>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [live, setLive] = useState<ListeningState | null>(null);
  const [message, setMessage] = useState<Message | null>(null);

  const listeningRef = useRef<Listening | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);
  const handledRef = useRef(new WeakSet<FinishedSession>());
  const liveKeyRef = useRef('');
  const mountedRef = useRef(false);

  // A session in progress holds back a reload onto a new app version.
  useUnsavedWork(phase !== 'idle');

  const refreshTotals = useCallback(
    (initial: boolean) =>
      store.weekTotals(now()).then(
        (next) => {
          if (mountedRef.current) setTotals(next);
        },
        () => {
          // The home screen stays usable; on a first failure the card does not show.
          if (mountedRef.current && initial) setTotals('failed');
        },
      ),
    [store, now],
  );

  useEffect(() => {
    mountedRef.current = true;
    void refreshTotals(true);
    return () => {
      mountedRef.current = false;
    };
  }, [refreshTotals]);

  const persist = useCallback(
    (record: PlaySession) => {
      store.save(record).then(
        () => {
          if (!mountedRef.current) return;
          setMessage({ kind: 'saved', playedMs: record.playedMs });
          void refreshTotals(false);
        },
        () => {
          if (mountedRef.current) setMessage({ kind: 'save-failed', record });
        },
      );
    },
    [store, refreshTotals],
  );

  // The one path every end of a session goes through (Stop, hidden page, unmount).
  const finish = useCallback(
    (session: FinishedSession) => {
      if (handledRef.current.has(session)) return;
      handledRef.current.add(session);
      unsubscribeRef.current?.();
      unsubscribeRef.current = null;
      listeningRef.current = null;
      if (mountedRef.current) {
        setPhase('idle');
        setLive(null);
      }
      if (session.playedMs <= 0) {
        if (mountedRef.current) setMessage({ kind: 'no-playing' });
        return;
      }
      persist({ id: crypto.randomUUID(), ...session });
    },
    [persist],
  );

  // Leaving the screen ends a running session so the microphone is released.
  useEffect(
    () => () => {
      const listening = listeningRef.current;
      if (listening) finish(listening.stop());
    },
    [finish],
  );

  const onStart = async () => {
    setPhase('starting');
    setMessage(null);
    let listening: Listening;
    try {
      // Called inside the tap: the audio context and microphone need the gesture (iOS).
      listening = await start();
    } catch (error) {
      if (!mountedRef.current) return;
      setMessage({ kind: 'mic-error', mic: error instanceof MicError ? error.kind : 'other' });
      setPhase('idle');
      return;
    }
    if (!mountedRef.current) {
      listening.stop();
      return;
    }
    listeningRef.current = listening;
    liveKeyRef.current = '';
    setPhase('listening');
    unsubscribeRef.current = listening.subscribe((state) => {
      if (state.finished) {
        finish(state.finished);
        return;
      }
      // Re-render only when the shown text changes (about once a second).
      const key = `${state.playing}|${Math.floor(state.playedMs / 1000)}|${Math.floor(state.elapsedMs / 1000)}`;
      if (key === liveKeyRef.current) return;
      liveKeyRef.current = key;
      setLive(state);
    });
  };

  const onStop = () => {
    const listening = listeningRef.current;
    if (listening) finish(listening.stop());
  };

  if (totals === null || totals === 'failed') return null;

  if (design === 'atlas') {
    const text =
      message?.kind === 'mic-error'
        ? MIC_MESSAGES[message.mic]
        : message?.kind === 'no-playing'
          ? NO_PLAYING
          : message?.kind === 'saved'
            ? savedMessage(message.playedMs)
            : message?.kind === 'save-failed'
              ? SAVE_FAILED
              : null;
    const alert = message?.kind === 'mic-error' || message?.kind === 'save-failed';
    return (
      <PlayedMinutesAtlas
        thisWeek={playedLabel(totals.thisWeekMs)}
        lastWeek={playedLabel(totals.lastWeekMs)}
        phase={phase}
        live={live}
        message={text === null ? null : { kind: alert ? 'alert' : 'status', text }}
        onSaveAgain={
          message?.kind === 'save-failed'
            ? () => {
                persist(message.record);
                setMessage(null);
              }
            : undefined
        }
        onStart={() => void onStart()}
        onStop={onStop}
      />
    );
  }

  return (
    <section
      aria-labelledby="played-minutes-title"
      className="flex w-full max-w-sm flex-col items-center gap-3 rounded-2xl bg-poster-surface p-4"
    >
      <h2 id="played-minutes-title" className="text-2xl font-extrabold">
        {TITLE}
      </h2>
      <dl className="grid w-full grid-cols-2 gap-2 text-xl">
        <div className="flex flex-col">
          <dt className="font-semibold">{THIS_WEEK}</dt>
          <dd data-testid="this-week">{playedLabel(totals.thisWeekMs)}</dd>
        </div>
        <div className="flex flex-col">
          <dt className="font-semibold">{LAST_WEEK}</dt>
          <dd data-testid="last-week">{playedLabel(totals.lastWeekMs)}</dd>
        </div>
      </dl>

      {phase === 'listening' && (
        <>
          <p role="status" className="text-2xl font-extrabold">
            {live?.playing ? HEARD : WAITING}
          </p>
          <p className="text-xl">{liveTimes(live?.playedMs ?? 0, live?.elapsedMs ?? 0)}</p>
          <button type="button" onClick={onStop} className={primaryButton}>
            {STOP}
          </button>
        </>
      )}
      {phase !== 'listening' && (
        <button type="button" onClick={() => void onStart()} disabled={phase === 'starting'} className={primaryButton}>
          {phase === 'starting' ? STARTING : START}
        </button>
      )}

      {message?.kind === 'mic-error' && (
        <p role="alert" className="text-xl">
          {MIC_MESSAGES[message.mic]}
        </p>
      )}
      {message?.kind === 'no-playing' && (
        <p role="status" className="text-xl">
          {NO_PLAYING}
        </p>
      )}
      {message?.kind === 'saved' && (
        <p role="status" className="text-xl">
          {savedMessage(message.playedMs)}
        </p>
      )}
      {message?.kind === 'save-failed' && (
        <>
          <p role="alert" className="text-xl">
            {SAVE_FAILED}
          </p>
          <button
            type="button"
            onClick={() => {
              persist(message.record);
              setMessage(null);
            }}
            className="min-h-14 rounded-2xl border-2 border-poster-line bg-poster-surface px-6 text-xl font-semibold"
          >
            {SAVE_AGAIN}
          </button>
        </>
      )}
    </section>
  );
}
