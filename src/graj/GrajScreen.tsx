import { useEffect, useRef, useState } from 'react';
import { createIndexedDbProfileStore, type ProfileStore } from '../profile/index.ts';
import {
  HEARD,
  liveTimes,
  NO_PLAYING,
  SAVE_AGAIN,
  SAVE_FAILED,
  savedMessage,
  WAITING,
  type PlaySessionStore,
} from '../played-minutes/index.ts';
import { useUnsavedWork } from '../pwa/index.ts';
import {
  AGAIN,
  BACK,
  CHECK_MELODY,
  CHOOSE_INSTRUMENT,
  CHORD_LABEL,
  FASTER,
  GAME_LISTEN,
  GAME_NO_WRONG,
  GAME_START,
  GAME_STOP,
  GAME_YOUR_TURN,
  HINT_EXTRAS_LABEL,
  HINT_HEADING,
  HINT_NO_WRONG,
  HINT_TONES_LABEL,
  HINT_UNKNOWN,
  HINT_UNPITCHED,
  hintKeyLine,
  KEY_DOWN,
  KEY_LABEL,
  KEY_UP,
  MINUTES_NOT_COUNTED,
  micOffMessage,
  OPENING_MIC,
  SAVING,
  SLOWER,
  STOP_LABEL,
  STYLE_LABEL,
  TEMPO_LABEL,
  tempoLabel,
  TITLE,
} from './copy.ts';
import type { ChordHint } from './hints/index.ts';
import { orderInstruments, type InstrumentChoice } from './instruments.ts';
import { keyName, BPM_STEP, MAX_BPM, MAX_KEY, MIN_BPM, MIN_KEY } from './music/theory.ts';
import { DEFAULT_PIECE, STYLES } from './repertoire/index.ts';
import { startGraj, type GrajSession, type GrajState } from './session.ts';

interface GrajScreenProps {
  onBack: () => void;
  /** Opens the melody check; the button is shown on the instrument picker only when given. */
  onCheckMelody?: () => void;
  profileStore?: ProfileStore;
  store?: PlaySessionStore;
  start?: typeof startGraj;
}

const bigButton =
  'min-h-14 rounded-2xl border-2 border-white/40 bg-white/10 px-5 text-xl font-semibold disabled:opacity-40';
const primaryButton =
  'min-h-14 rounded-2xl bg-amber-300 px-6 text-2xl font-extrabold text-blue-950 disabled:opacity-40';
const stepperButton =
  'min-h-14 min-w-14 rounded-2xl border-2 border-white/40 bg-white/10 text-3xl font-extrabold disabled:opacity-40';

function Stepper({
  label,
  value,
  downLabel,
  upLabel,
  onDown,
  onUp,
  downDisabled,
  upDisabled,
}: {
  label: string;
  value: string;
  downLabel: string;
  upLabel: string;
  onDown: () => void;
  onUp: () => void;
  downDisabled: boolean;
  upDisabled: boolean;
}) {
  return (
    <div role="group" aria-label={label} className="flex w-full items-center justify-between gap-3">
      <button type="button" aria-label={downLabel} onClick={onDown} disabled={downDisabled} className={stepperButton}>
        −
      </button>
      <div className="flex flex-col">
        <span className="text-lg font-semibold">{label}</span>
        <span data-testid={`${label}-value`} className="text-2xl font-extrabold">
          {value}
        </span>
      </div>
      <button type="button" aria-label={upLabel} onClick={onUp} disabled={upDisabled} className={stepperButton}>
        +
      </button>
    </div>
  );
}

function HintPanel({ hint, instrument }: { hint: ChordHint | null; instrument: string }) {
  if (!hint) return null;
  return (
    <section aria-labelledby="hint-title" className="flex w-full flex-col gap-2 rounded-2xl border-2 border-white/40 p-3">
      <h2 id="hint-title" className="text-lg font-extrabold">
        {HINT_HEADING}
      </h2>
      {hint.kind === 'unpitched' ? (
        <p className="text-lg">{HINT_UNPITCHED}</p>
      ) : (
        <>
          <div className="flex flex-col gap-1">
            <span className="text-base font-semibold">{HINT_TONES_LABEL}</span>
            <ul data-testid="hint-tones" className="flex flex-wrap gap-2">
              {hint.tones.map((note) => (
                <li key={note} className="min-w-12 rounded-xl bg-amber-300 px-3 py-1 text-center text-2xl font-extrabold text-blue-950">
                  {note}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-base font-semibold">{HINT_EXTRAS_LABEL}</span>
            <ul data-testid="hint-extras" className="flex flex-wrap gap-2">
              {hint.extras.map((note) => (
                <li key={note} className="min-w-12 rounded-xl border-2 border-dashed border-amber-300 px-3 py-1 text-center text-2xl font-bold">
                  {note}
                </li>
              ))}
            </ul>
          </div>
          {hint.transposed && (
            <p data-testid="hint-key" className="text-base">
              {hintKeyLine(instrument, hint.writtenKey, hint.tuning)}
            </p>
          )}
          {!hint.known && <p className="text-base">{HINT_UNKNOWN}</p>}
        </>
      )}
      <p className="text-base">{HINT_NO_WRONG}</p>
    </section>
  );
}

/** Graj: choose an instrument, then play with the generated backing track while minutes are counted. */
export function GrajScreen({ onBack, onCheckMelody, profileStore: injectedProfile, store, start = startGraj }: GrajScreenProps) {
  const [profileStore] = useState(() => injectedProfile ?? createIndexedDbProfileStore());
  const [profileInstruments, setProfileInstruments] = useState<string[]>([]);
  const [session, setSession] = useState<GrajSession | null>(null);
  const [view, setView] = useState<GrajState | null>(null);
  const [instrument, setInstrument] = useState('');
  const sessionRef = useRef<GrajSession | null>(null);

  useUnsavedWork(view?.phase === 'playing');

  useEffect(() => {
    let active = true;
    profileStore.load().then(
      (profile) => {
        if (active && profile) setProfileInstruments(profile.instruments.map((instrument) => instrument.name));
      },
      () => {}, // a failed load only loses the ordering
    );
    return () => {
      active = false;
    };
  }, [profileStore]);

  useEffect(() => {
    if (!session) return;
    return session.subscribe(setView);
  }, [session]);

  // Leaving the screen ends a running session: the sound stops and the microphone is released.
  useEffect(
    () => () => {
      sessionRef.current?.stop();
    },
    [],
  );

  const onChoose = (choice: InstrumentChoice) => {
    // Called inside the tap: the audio contexts need the gesture (iOS).
    const started = start({ instrument: choice.name, store });
    sessionRef.current = started;
    setInstrument(choice.name);
    setView(started.state());
    setSession(started);
  };

  const reset = () => {
    sessionRef.current?.stop();
    sessionRef.current = null;
    setSession(null);
    setView(null);
  };

  if (!session || !view) {
    return (
      <section aria-labelledby="graj-title" className="flex w-full max-w-sm flex-col items-center gap-5">
        <h1 id="graj-title" className="text-4xl font-extrabold">
          {TITLE}
        </h1>
        <p className="text-2xl font-semibold">{CHOOSE_INSTRUMENT}</p>
        <div className="grid w-full grid-cols-2 gap-3">
          {orderInstruments(profileInstruments).map((choice) => (
            <button
              key={choice.label}
              type="button"
              onClick={() => onChoose(choice)}
              className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl bg-amber-300 px-3 text-xl font-extrabold text-blue-950"
            >
              <span aria-hidden="true" className="text-4xl">
                {choice.icon}
              </span>
              {choice.label}
            </button>
          ))}
        </div>
        {onCheckMelody && (
          <button type="button" onClick={onCheckMelody} className={bigButton}>
            {CHECK_MELODY}
          </button>
        )}
        <button type="button" onClick={onBack} className={bigButton}>
          {BACK}
        </button>
      </section>
    );
  }

  const ended = view.phase === 'ended';
  const { settings } = view;
  const micOff = view.mic === 'denied' || view.mic === 'unavailable' || view.mic === 'failed';

  return (
    <section aria-labelledby="graj-title" className="flex w-full max-w-sm flex-col items-center gap-4">
      <h1 id="graj-title" className="text-2xl font-extrabold">
        {TITLE}: {DEFAULT_PIECE.title}
      </h1>
      <p className="text-lg">{DEFAULT_PIECE.origin}</p>

      {!ended && (
        <>
          <div className="flex flex-col items-center">
            <span className="text-lg font-semibold">{CHORD_LABEL}</span>
            <span data-testid="chord" className="text-7xl font-extrabold">
              {view.chord ?? '…'}
            </span>
          </div>

          <div className="flex w-full flex-col items-center gap-2">
            <button
              type="button"
              aria-pressed={view.game.on}
              onClick={() => session.setGame(!view.game.on)}
              className={`min-h-14 w-full rounded-2xl border-2 px-4 text-xl font-semibold ${
                view.game.on ? 'border-amber-300 bg-amber-300 text-blue-950' : 'border-white/40 bg-white/10'
              }`}
            >
              {view.game.on ? GAME_STOP : GAME_START}
            </button>
            {view.game.on && (
              <>
                <p role="status" data-testid="answer-turn" className="text-center text-3xl font-extrabold">
                  {view.game.turn === 'answer' ? GAME_YOUR_TURN : GAME_LISTEN}
                </p>
                <p className="text-base">{GAME_NO_WRONG}</p>
              </>
            )}
          </div>

          <HintPanel hint={view.hint} instrument={instrument} />

          <div role="radiogroup" aria-label={STYLE_LABEL} className="grid w-full grid-cols-3 gap-2">
            {STYLES.map((style) => {
              const selected = settings.styleId === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => session.setStyle(style.id)}
                  className={`min-h-14 rounded-2xl border-2 px-2 text-xl font-semibold ${
                    selected ? 'border-amber-300 bg-amber-300 text-blue-950' : 'border-white/40 bg-white/10'
                  }`}
                >
                  {style.label}
                </button>
              );
            })}
          </div>

          <Stepper
            label={TEMPO_LABEL}
            value={tempoLabel(settings.bpm)}
            downLabel={SLOWER}
            upLabel={FASTER}
            onDown={() => session.setTempo(settings.bpm - BPM_STEP)}
            onUp={() => session.setTempo(settings.bpm + BPM_STEP)}
            downDisabled={settings.bpm <= MIN_BPM}
            upDisabled={settings.bpm >= MAX_BPM}
          />
          <Stepper
            label={KEY_LABEL}
            value={keyName(settings.key)}
            downLabel={KEY_DOWN}
            upLabel={KEY_UP}
            onDown={() => session.setKey(settings.key - 1)}
            onUp={() => session.setKey(settings.key + 1)}
            downDisabled={settings.key <= MIN_KEY}
            upDisabled={settings.key >= MAX_KEY}
          />

          <div role="status" className="flex flex-col items-center gap-1">
            {view.mic === 'pending' && <p className="text-xl">{OPENING_MIC}</p>}
            {view.mic === 'listening' && (
              <>
                <p className="text-2xl font-extrabold">{view.heard ? HEARD : WAITING}</p>
                <p className="text-xl">{liveTimes(view.playedMs, view.elapsedMs)}</p>
              </>
            )}
            {micOff && <p className="text-xl">{micOffMessage(view.mic as 'denied' | 'unavailable' | 'failed')}</p>}
          </div>

          <button type="button" onClick={() => session.stop()} className={primaryButton}>
            {STOP_LABEL}
          </button>
        </>
      )}

      {ended && (
        <>
          <div role="status" className="flex flex-col items-center gap-2 text-xl">
            {view.result === 'saving' && <p>{SAVING}</p>}
            {view.result === 'saved' && <p>{savedMessage(view.playedMs)}</p>}
            {view.result === 'no-playing' && <p>{micOff ? MINUTES_NOT_COUNTED : NO_PLAYING}</p>}
          </div>
          {view.result === 'save-failed' && (
            <>
              <p role="alert" className="text-xl">
                {SAVE_FAILED}
              </p>
              <button type="button" onClick={() => session.retrySave()} className={bigButton}>
                {SAVE_AGAIN}
              </button>
            </>
          )}
          <button type="button" onClick={reset} className={primaryButton}>
            {AGAIN}
          </button>
          <button type="button" onClick={onBack} className={bigButton}>
            {BACK}
          </button>
        </>
      )}

      {!ended && (
        <button
          type="button"
          onClick={() => {
            reset();
            onBack();
          }}
          className={bigButton}
        >
          {BACK}
        </button>
      )}
    </section>
  );
}
