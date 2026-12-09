// "Sprawdź melodię": the player option inside Graj (#melodia). Follows the
// spike's recording flow but sends nothing, stores nothing and shows no score.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useDesign } from '../design-choice/index.ts';
import { createIndexedDbProfileStore, type ProfileStore } from '../profile/index.ts';
import { useUnsavedWork } from '../pwa/index.ts';
import type { InstrumentChoice } from '../graj/instruments.ts';
import { createMetronome, type Metronome } from '../spike-nuty/audio/metronome.ts';
import { createAudioContext, MicError, openMic, type Mic, type MicErrorKind } from '../spike-nuty/audio/mic.ts';
import { createPitchTracker, type PitchTracker } from '../spike-nuty/audio/pitchTracker.ts';
import {
  analysedFrames,
  eighthMs,
  gradeRecording,
  melodyLengthEighths,
  segment,
  soundingToWritten,
  type NoteEvent,
  type PitchFrame,
} from '../spike-nuty/logic/index.ts';
import { refIndexAt } from '../spike-nuty/results.ts';
import { Staff } from '../spike-nuty/Staff.tsx';
import { gradeColour, referenceBars, toAlignedBars } from '../spike-nuty/staffModel.ts';
import type { AttemptEnd } from '../spike-nuty/telemetry/record.ts';
import * as copy from './copy.ts';
import { CHECK_MELODIES, checkInstruments, describeCheck, transpositionFor } from './melodyCheck.ts';
import { MelodyCheckAtlasView } from './MelodyCheckScreen.atlas.tsx';

const BPM = 60;
const PREP_SEC = 5;
const BEATS_PER_BAR = 4;
/** Every audible click opens a window this long that the segmenter skips. */
const CLICK_IGNORE_MS = 80;

type Phase = 'idle' | 'starting' | 'recording' | 'done' | 'error';

interface Beat {
  bar: number;
  beat: number;
  isCountIn: boolean;
}

interface Session {
  ctx: AudioContext;
  mic: Mic | null;
  metronome: Metronome | null;
  tracker: PitchTracker | null;
  timers: Array<ReturnType<typeof setTimeout>>;
}

interface Recording {
  events: NoteEvent[];
  bpm: number;
  frames: PitchFrame[];
  ended: AttemptEnd;
}

const bigButton =
  'min-h-14 rounded-2xl border-2 border-poster-line bg-poster-surface px-5 text-xl font-semibold disabled:opacity-40';
const primaryButton =
  'poster-action';

function Cue({ prepLeft, beat }: { prepLeft: number | null; beat: Beat | null }) {
  let label: string;
  let big: string;
  let small = ' ';
  if (prepLeft !== null && prepLeft > 0) {
    label = copy.GET_READY;
    big = String(prepLeft);
  } else if (beat === null || beat.isCountIn) {
    label = copy.COUNT_IN;
    big = beat === null ? ' ' : String(beat.beat);
  } else {
    label = ' ';
    big = copy.PLAY_NOW;
    small = copy.barLabel(beat.bar);
  }
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center py-2 text-center">
      <p className="text-2xl font-bold">{label}</p>
      <p className="text-7xl font-bold tabular-nums">{big}</p>
      <p className="text-sm">{small}</p>
    </div>
  );
}

interface MelodyCheckScreenProps {
  onBack: () => void;
  profileStore?: ProfileStore;
}

export default function MelodyCheckScreen({ onBack, profileStore: injectedProfile }: MelodyCheckScreenProps) {
  const design = useDesign();
  const [profileStore] = useState(() => injectedProfile ?? createIndexedDbProfileStore());
  const [profileInstruments, setProfileInstruments] = useState<string[]>([]);
  const [instrument, setInstrument] = useState<InstrumentChoice | null>(null);
  const [melodyId, setMelodyId] = useState(CHECK_MELODIES[0].id);
  const [phase, setPhase] = useState<Phase>('idle');
  const [micError, setMicError] = useState<MicErrorKind | null>(null);
  const [prepLeft, setPrepLeft] = useState<number | null>(null);
  const [beat, setBeat] = useState<Beat | null>(null);
  const [recording, setRecording] = useState<Recording | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const contentRef = useRef<HTMLElement>(null);
  const ctxRef = useRef<AudioContext | null>(null);

  const melody = CHECK_MELODIES.find((m) => m.id === melodyId) ?? CHECK_MELODIES[0];
  const transposition = transpositionFor(instrument?.name ?? '');
  const busy = phase === 'starting' || phase === 'recording';

  useUnsavedWork(busy);

  useEffect(() => {
    if (phase === 'done') contentRef.current?.scrollIntoView?.({ block: 'start' });
  }, [phase]);

  useEffect(() => {
    let active = true;
    profileStore.load().then(
      (profile) => {
        if (active && profile) setProfileInstruments(profile.instruments.map((i) => i.name));
      },
      () => {}, // a failed load only loses the ordering
    );
    return () => {
      active = false;
    };
  }, [profileStore]);

  const graded = useMemo(() => {
    if (!recording) return null;
    const written = recording.events.map((e) => ({ ...e, midi: soundingToWritten(e.midi, transposition) }));
    return gradeRecording(melody, written, recording.bpm, { ignoreOctave: true, autoLatency: true });
  }, [recording, melody, transposition]);

  const description = useMemo(
    () => (recording && graded ? describeCheck({ graded, recording, ended: recording.ended }) : null),
    [recording, graded],
  );

  const currentRef =
    phase === 'recording' && beat !== null && !beat.isCountIn
      ? refIndexAt(melody, ((beat.bar - 1) * BEATS_PER_BAR + (beat.beat - 1)) * 2)
      : null;
  const bars = useMemo(
    () =>
      graded && description?.kind === 'checked'
        ? toAlignedBars(graded.result, melodyLengthEighths(melody))
        : referenceBars(melody, currentRef),
    [graded, description, melody, currentRef],
  );

  /** Tears the session down; returns what the recording captured. */
  const teardown = () => {
    const session = sessionRef.current;
    sessionRef.current = null;
    if (!session) return null;
    for (const timer of session.timers) clearTimeout(timer);
    session.metronome?.stop();
    const frames = session.tracker?.frames() ?? [];
    const clicks = session.metronome?.clickTimesMs() ?? [];
    session.tracker?.stop();
    session.mic?.stop();
    void session.ctx.suspend().catch(() => undefined);
    return { frames, clicks };
  };

  const stop = (ended: AttemptEnd) => {
    const captured = teardown();
    setBeat(null);
    setPrepLeft(null);
    if (!captured) return;
    const ignoreWindows = captured.clicks.map((t): [number, number] => [t, t + CLICK_IGNORE_MS]);
    // Nothing played during the prep time or the count-in is graded.
    const earliestMs = -eighthMs(BPM) / 2;
    const frames = captured.frames.filter((frame) => frame.timeMs >= earliestMs);
    setRecording({
      events: segment(frames, { ignoreWindows }),
      bpm: BPM,
      frames: analysedFrames(frames, ignoreWindows),
      ended,
    });
    setPhase('done');
  };

  const start = async () => {
    if (sessionRef.current) return;
    setMicError(null);
    setRecording(null);
    setBeat(null);
    setPrepLeft(null);
    setPhase('starting');
    // Both calls happen synchronously inside the tap: iOS Safari needs it.
    const ctx = ctxRef.current ?? createAudioContext();
    ctxRef.current = ctx;
    const resumed = ctx.resume();
    const session: Session = { ctx, mic: null, metronome: null, tracker: null, timers: [] };
    sessionRef.current = session;
    try {
      session.mic = await openMic(ctx);
      await resumed;
    } catch (error) {
      if (sessionRef.current === session) {
        teardown();
        setMicError(error instanceof MicError ? error.kind : 'other');
        setPhase('error');
      }
      return;
    }
    if (sessionRef.current !== session) {
      // Stopped or unmounted while waiting for the permission.
      session.mic.stop();
      return;
    }

    const metronome = createMetronome(ctx, { bpm: BPM, beatsPerBar: BEATS_PER_BAR, silentAfterCountIn: false });
    metronome.onBeat((bar, beatInBar, isCountIn) => setBeat({ bar, beat: beatInBar, isCountIn }));
    session.metronome = metronome;
    const downbeatSec = metronome.start(PREP_SEC);
    session.tracker = createPitchTracker(ctx, session.mic.source, downbeatSec);

    setPrepLeft(PREP_SEC);
    for (let elapsed = 1; elapsed <= PREP_SEC; elapsed += 1) {
      session.timers.push(setTimeout(() => setPrepLeft(PREP_SEC - elapsed), elapsed * 1000));
    }

    // Auto-stop one bar after the melody ends.
    const recordMs = (melodyLengthEighths(melody) + 2 * BEATS_PER_BAR) * eighthMs(BPM);
    const untilDownbeatMs = Math.max(0, (downbeatSec - ctx.currentTime) * 1000);
    session.timers.push(setTimeout(() => stop('complete'), untilDownbeatMs + recordMs));
    setPhase('recording');
  };

  const changeMelody = () => {
    setRecording(null);
    setPhase('idle');
  };

  // Stop the microphone and the metronome when the screen goes away.
  useEffect(
    () => () => {
      teardown();
    },
    [],
  );

  const back = () => {
    teardown();
    onBack();
  };

  if (design === 'atlas') {
    return (
      <MelodyCheckAtlasView
        instrument={instrument}
        choices={checkInstruments(profileInstruments)}
        onChoose={setInstrument}
        melodyId={melodyId}
        melodyTitle={melody.title}
        onMelody={setMelodyId}
        phase={phase}
        bars={bars}
        prepLeft={prepLeft}
        beat={beat}
        micError={micError}
        description={description}
        onStart={() => void start()}
        onStop={() => stop('stopped')}
        onChangeMelody={changeMelody}
        onBack={back}
        sectionRef={contentRef}
      />
    );
  }

  if (instrument === null) {
    return (
      <section aria-labelledby="melodia-title" className="flex w-full max-w-sm flex-col items-center gap-5">
        <h1 id="melodia-title" className="text-4xl font-extrabold">
          {copy.TITLE}
        </h1>
        <p className="text-2xl font-semibold">{copy.CHOOSE_INSTRUMENT}</p>
        <div className="grid w-full grid-cols-2 gap-3">
          {checkInstruments(profileInstruments).map((choice) => (
            <button
              key={choice.label}
              type="button"
              onClick={() => setInstrument(choice)}
              className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl bg-poster-yellow px-3 text-xl font-extrabold text-poster-on-paper"
            >
              <span aria-hidden="true" className="text-4xl">
                {choice.icon}
              </span>
              {choice.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={back} className={bigButton}>
          {copy.BACK}
        </button>
      </section>
    );
  }

  const showResult = phase === 'done' && description !== null;

  return (
    <section ref={contentRef} aria-labelledby="melodia-title" className="flex w-full max-w-md flex-col items-center gap-4">
      <header className="poster-screen-header">
        <button type="button" className="poster-back" aria-label={copy.BACK} onClick={back}>←</button>
        <h1 id="melodia-title" className="text-3xl">{copy.TITLE}</h1>
      </header>

      {(busy || showResult) && (
        <div className="poster-panel flex w-full items-center justify-between gap-2">
          <span>{copy.MELODY_LABEL}</span>
          <strong>{melody.title}</strong>
        </div>
      )}

      {!busy && !showResult && (
        <div role="radiogroup" aria-label={copy.MELODY_LABEL} className="poster-panel grid w-full gap-2">
          <p className="font-bold">{copy.MELODY_LABEL}</p>
          {CHECK_MELODIES.map((m) => {
            const selected = m.id === melodyId;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setMelodyId(m.id)}
                className={`min-h-14 rounded-2xl border-2 px-3 text-xl font-semibold ${
                  selected ? 'border-poster-highlight bg-poster-yellow text-poster-on-paper' : 'border-poster-line bg-poster-surface'
                }`}
              >
                {m.title}
              </button>
            );
          })}
        </div>
      )}

      <section aria-label={copy.STAFF_HEADING} className="poster-panel w-full text-left">
        <h2 className="mb-2 text-xl">{copy.STAFF_HEADING}</h2>
        <Staff bars={bars} />
      </section>

      {phase === 'starting' && <p className="text-xl">{copy.STARTING}</p>}
      {phase === 'recording' && <Cue prepLeft={prepLeft} beat={beat} />}

      {phase === 'error' && micError !== null && (
        <div role="alert" className="flex flex-col items-center gap-2 text-xl">
          <p>{copy.MIC_ERRORS[micError]}</p>
          <button type="button" className={bigButton} onClick={() => void start()}>
            {copy.RETRY_BUTTON}
          </button>
        </div>
      )}

      {showResult && (
        <section aria-label={copy.RESULT_HEADING} className="poster-panel melody-result flex w-full flex-col gap-3 text-left">
          <h2 className="text-2xl font-extrabold">{copy.RESULT_HEADING}</h2>
          {description.kind === 'not-recognized' ? (
            <div role="status" className="flex flex-col gap-1 text-xl">
              <p>{copy.NOT_RECOGNIZED}</p>
              <p>{copy.NOT_RECOGNIZED_TIP}</p>
            </div>
          ) : (
            <>
              <p role="status" className="text-xl font-semibold">
                {description.summary}
              </p>
              {description.differing.length === 0 ? (
                <p className="text-xl">{copy.ALL_MATCH}</p>
              ) : (
                <>
                  <h3 className="text-lg font-semibold">{copy.DIFFERING_HEADING}</h3>
                  <ul className="flex flex-col gap-1 text-lg">
                    {description.differing.map((note) => (
                      <li key={note.nr}>
                        Nuta {note.nr}, {note.name}: {note.what}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <ul className="flex flex-col gap-1 text-sm">
                {copy.LEGEND.map(([grade, text]) => (
                  <li key={grade} className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-block h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: gradeColour(grade) }}
                    />
                    {text}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      <div className="flex w-full flex-col gap-3">
        {busy ? (
          <button type="button" className={primaryButton} onClick={() => stop('stopped')}>
            {copy.STOP_BUTTON}
          </button>
        ) : showResult ? (
          <>
            <button type="button" className={primaryButton} onClick={() => void start()}>
              {copy.PLAY_AGAIN_BUTTON}
            </button>
            <button type="button" className={bigButton} onClick={changeMelody}>
              {copy.CHANGE_MELODY_BUTTON}
            </button>
          </>
        ) : (
          phase !== 'error' && (
            <button type="button" className={primaryButton} onClick={() => void start()}>
              {copy.START_BUTTON}
            </button>
          )
        )}
      </div>
    </section>
  );
}
