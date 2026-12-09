import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { BPM_STEP, keyName, MAX_BPM, MAX_KEY, MIN_BPM, MIN_KEY } from '../graj/music/theory.ts';
import { DEFAULT_STYLE_ID, findStyle, STYLES } from '../graj/repertoire/index.ts';
import { FASTER, KEY_DOWN, KEY_UP, SLOWER, tempoLabel } from '../graj/copy.ts';
import { orderInstruments, type InstrumentChoice } from '../graj/instruments.ts';
import { DEFAULT_PIECE } from '../graj/repertoire/index.ts';
import { useDesign } from '../design-choice/index.ts';
import { Stepper } from '../graj/Stepper.tsx';
import { createIndexedDbPlaySessionStore, type PlaySessionStore } from '../played-minutes/index.ts';
import { createIndexedDbProfileStore, type ProfileStore } from '../profile/index.ts';
import { shareFile } from '../progress-card/index.ts';
import { useUnsavedWork } from '../pwa/index.ts';
import {
  AGAIN,
  BACK,
  BASE_BACKING,
  BASE_CHOICE,
  BASE_TRACK,
  CHOOSE_INSTRUMENT,
  COUNT_IN,
  DELETE,
  DELETE_CONFIRM,
  DELETE_KEEP,
  DELETE_TRACK_LABEL,
  deleteTrackConfirm,
  FINISHING,
  HEADPHONES_TIP,
  IMPORT_ERRORS,
  KEY_LABEL,
  LISTEN,
  LOAD_TRACK,
  LOADING_TRACK,
  micFailedMessage,
  NO_TAKES,
  NO_TRACKS,
  PLAY_FAILED,
  PREPARE_FAILED,
  PREPARING,
  RECORD,
  SAVE_FAILED,
  SAVED,
  SHARE,
  SHARE_FAILED,
  SHARE_PREPARING,
  SHARE_SEND,
  SHARE_TITLE_TEXT,
  STOP_LISTENING,
  STOP_RECORDING,
  STYLE_LABEL,
  takeLength,
  takeSummary,
  TAKES_TITLE,
  TEMPO_LABEL,
  timerLabel,
  TITLE,
  TOO_SHORT,
  TRACK_COUNT_IN,
  trackTakeSummary,
  TRACKS_TITLE,
} from './copy.ts';
import { DograjScreenAtlas } from './DograjScreen.atlas.tsx';
import { defaultImportDeps, importTrack as importTrackFile, type ImportFailure } from './importTrack.ts';
import { exportFileName, mixdownTake } from './mixdown.ts';
import { playTake, type Playback, type PlayTake } from './playback.ts';
import { startTake, type TakeSession, type TakeState } from './session.ts';
import type { BackingBase, Take, TakeBase } from './take.ts';
import { createIndexedDbTakeStore, type TakeStore } from './takeStore.ts';
import type { Track } from './track.ts';
import { createIndexedDbTrackStore, type TrackStore } from './trackStore.ts';
import { encodeWav } from './wav.ts';

interface DograjScreenProps {
  onBack: () => void;
  profileStore?: ProfileStore;
  takeStore?: TakeStore;
  playSessionStore?: PlaySessionStore;
  trackStore?: TrackStore;
  /** Loads a picked file as a track; defaults to the real import into `trackStore`. */
  importTrack?: (file: File) => ReturnType<typeof importTrackFile>;
  mixdown?: typeof mixdownTake;
  share?: typeof shareFile;
  start?: typeof startTake;
  play?: PlayTake;
}

const bigButton =
  'min-h-14 rounded-2xl border-2 border-poster-line bg-poster-surface px-5 text-xl font-semibold disabled:opacity-40';
const primaryButton =
  'poster-action';

type BaseKind = TakeBase['kind'];

/** The file of the whole being prepared or ready to send, for one take. */
interface Export {
  id: string;
  status: 'preparing' | 'ready' | 'failed';
  file: File | null;
}

const RUNNING = new Set<TakeState['phase']>(['preparing', 'count-in', 'recording', 'finishing']);

interface Setup {
  styleId: string;
  bpm: number;
  key: number;
}

const initialSetup = (): Setup => ({
  styleId: DEFAULT_STYLE_ID,
  bpm: findStyle(DEFAULT_STYLE_ID).defaultBpm,
  key: 0,
});

const clampBpm = (bpm: number) => Math.min(MAX_BPM, Math.max(MIN_BPM, bpm));
const clampKey = (key: number) => Math.min(MAX_KEY, Math.max(MIN_KEY, key));

/** Dograj się: choose an instrument, record a track over the backing, listen to the whole, keep takes on the phone. */
export function DograjScreen({
  onBack,
  profileStore: injectedProfile,
  takeStore: injectedTakes,
  playSessionStore,
  trackStore: injectedTracks,
  importTrack,
  mixdown = mixdownTake,
  share = shareFile,
  start = startTake,
  play = playTake,
}: DograjScreenProps) {
  const design = useDesign();
  const [profileStore] = useState(() => injectedProfile ?? createIndexedDbProfileStore());
  const [takeStore] = useState(() => injectedTakes ?? createIndexedDbTakeStore());
  const [playStore] = useState(() => playSessionStore ?? createIndexedDbPlaySessionStore());
  const [trackStore] = useState(() => injectedTracks ?? createIndexedDbTrackStore());
  const [profileInstruments, setProfileInstruments] = useState<string[]>([]);
  const [instrument, setInstrument] = useState<InstrumentChoice | null>(null);
  const [setup, setSetup] = useState<Setup>(initialSetup);
  const [session, setSession] = useState<TakeSession | null>(null);
  const [view, setView] = useState<TakeState | null>(null);
  const [takes, setTakes] = useState<Take[]>([]);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const [playFailed, setPlayFailed] = useState(false);
  const [baseKind, setBaseKind] = useState<BaseKind>('backing');
  const [tracks, setTracks] = useState<Track[]>([]);
  const [trackId, setTrackId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<ImportFailure | null>(null);
  const [confirmingTrack, setConfirmingTrack] = useState<string | null>(null);
  const [exporting, setExporting] = useState<Export | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sessionRef = useRef<TakeSession | null>(null);
  const playbackRef = useRef<Playback | null>(null);

  const running = view !== null && RUNNING.has(view.phase);
  useUnsavedWork(running);

  useEffect(() => {
    let active = true;
    profileStore.load().then(
      (profile) => {
        if (active && profile) setProfileInstruments(profile.instruments.map((item) => item.name));
      },
      () => {}, // a failed load only loses the ordering
    );
    return () => {
      active = false;
    };
  }, [profileStore]);

  const refreshTakes = () => {
    takeStore.list().then(setTakes, () => {});
  };
  useEffect(() => {
    let active = true;
    takeStore.list().then(
      (list) => {
        if (active) setTakes(list);
      },
      () => {},
    );
    return () => {
      active = false;
    };
  }, [takeStore]);

  useEffect(() => {
    let active = true;
    trackStore.list().then(
      (list) => {
        if (active) setTracks(list);
      },
      () => {},
    );
    return () => {
      active = false;
    };
  }, [trackStore]);

  useEffect(() => {
    if (!session) return;
    return session.subscribe(setView);
  }, [session]);

  // Refresh the list once a take has been written.
  const result = view?.result;
  useEffect(() => {
    if (result === 'saved') {
      let active = true;
      takeStore.list().then(
        (list) => {
          if (active) setTakes(list);
        },
        () => {},
      );
      return () => {
        active = false;
      };
    }
  }, [result, takeStore]);

  // Leaving the screen ends a running take and stops playback.
  useEffect(
    () => () => {
      sessionRef.current?.stop();
      playbackRef.current?.stop();
    },
    [],
  );

  // Bumped whenever a new take starts, so a late file for an earlier take is dropped.
  const exportSeq = useRef(0);

  const resetExport = () => {
    exportSeq.current += 1;
    setExporting(null);
  };

  const stopPlayback = () => {
    playbackRef.current?.stop();
    playbackRef.current = null;
    setPlaying(null);
  };

  const record = () => {
    if (!instrument) return;
    stopPlayback();
    resetExport();
    const chosen = tracks.find((item) => item.id === trackId);
    if (baseKind === 'track' && !chosen) return;
    const base: TakeBase =
      baseKind === 'track' && chosen
        ? { kind: 'track', trackId: chosen.id, title: chosen.title }
        : ({
            kind: 'backing',
            pieceId: DEFAULT_PIECE.id,
            styleId: setup.styleId,
            bpm: setup.bpm,
            key: setup.key,
          } satisfies BackingBase);
    // Called inside the tap: the audio context and the microphone need the gesture (iOS).
    const started = start({
      instrument: instrument.name,
      base,
      takeStore,
      playSessionStore: playStore,
      trackStore,
    });
    sessionRef.current = started;
    setView(started.state());
    setSession(started);
  };

  const again = () => {
    stopPlayback();
    resetExport();
    sessionRef.current?.stop();
    sessionRef.current = null;
    setSession(null);
    setView(null);
  };

  const listen = (id: string, take: Take, loadPcm: () => Promise<ArrayBuffer | null>) => {
    if (playing === id) {
      stopPlayback();
      return;
    }
    playbackRef.current?.stop();
    setPlayFailed(false);
    // Called inside the tap: playback creates its own audio context.
    const playback = play(take, loadPcm, { trackStore });
    playbackRef.current = playback;
    setPlaying(id);
    playback.ended.then(
      () => {
        if (playbackRef.current === playback) {
          playbackRef.current = null;
          setPlaying(null);
        }
      },
      () => {
        if (playbackRef.current === playback) {
          playbackRef.current = null;
          setPlaying(null);
          setPlayFailed(true);
        }
      },
    );
  };

  const remove = (id: string) => {
    if (playing === id) stopPlayback();
    setConfirming(null);
    takeStore.remove(id).then(refreshTakes, refreshTakes);
  };

  const refreshTracks = () => {
    trackStore.list().then(setTracks, () => {});
  };

  const pickFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    setImporting(true);
    setImportError(null);
    try {
      const result = await (importTrack
        ? importTrack(file)
        : importTrackFile(file, { ...defaultImportDeps(), store: trackStore }));
      if (result.ok) {
        setTrackId(result.track.id);
        refreshTracks();
      } else {
        setImportError(result.reason);
      }
    } catch {
      setImportError('unreadable');
    } finally {
      setImporting(false);
      input.value = '';
    }
  };

  const removeTrack = (id: string) => {
    setConfirmingTrack(null);
    if (trackId === id) setTrackId(null);
    const overTrack = (takeId: string) => takes.some((item) => item.id === takeId && item.base.kind === 'track' && item.base.trackId === id);
    if (playing && overTrack(playing)) stopPlayback();
    const refresh = () => {
      refreshTracks();
      refreshTakes();
    };
    trackStore.remove(id).then(refresh, refresh);
  };

  /** Prepares the file of the whole; the next tap on "Wyślij plik" shares it, inside its own gesture. */
  const prepareExport = (id: string, source: Take, loadPcm: () => Promise<ArrayBuffer | null>) => {
    const seq = ++exportSeq.current;
    setExporting({ id, status: 'preparing', file: null });
    loadPcm()
      .then(async (pcm) => {
        if (!pcm) throw new Error('missing audio');
        const mixed = await mixdown(source, pcm, { trackStore });
        const file = new File([encodeWav(mixed.samples, mixed.sampleRate)], exportFileName(source), {
          type: 'audio/wav',
        });
        setExporting((now) => (seq === exportSeq.current && now?.id === id ? { id, status: 'ready', file } : now));
      })
      .catch(() =>
        setExporting((now) => (seq === exportSeq.current && now?.id === id ? { id, status: 'failed', file: null } : now)),
      );
  };

  const sendExport = (file: File) => {
    // Straight from the tap: sharing a file needs the user activation.
    share(file, { title: SHARE_TITLE_TEXT }).then(
      () => setExporting(null),
      () => setExporting((now) => (now ? { ...now, status: 'failed', file: null } : now)),
    );
  };

  /** The share control of one take: "Udostępnij", then "Przygotowuję plik…", then "Wyślij plik". */
  const shareControl = (id: string, source: Take, loadPcm: () => Promise<ArrayBuffer | null>, className: string) => {
    const mine = exporting?.id === id ? exporting : null;
    if (mine?.status === 'preparing') return <p className="text-lg">{SHARE_PREPARING}</p>;
    if (mine?.status === 'ready' && mine.file) {
      const file = mine.file;
      return (
        <button type="button" onClick={() => sendExport(file)} className={className}>
          {SHARE_SEND}
        </button>
      );
    }
    return (
      <>
        <button type="button" onClick={() => prepareExport(id, source, loadPcm)} className={className}>
          {SHARE}
        </button>
        {mine?.status === 'failed' && (
          <p role="alert" className="text-lg">
            {SHARE_FAILED}
          </p>
        )}
      </>
    );
  };

  if (design === 'atlas') {
    // A take ended before it began (result null) is a cancel: back to the setup view.
    const atlasFinished =
      view !== null &&
      !running &&
      view.phase !== 'mic-failed' &&
      view.phase !== 'prepare-failed' &&
      !(view.phase === 'done' && view.result === null);
    const chosenTrack = tracks.find((item) => item.id === trackId) ?? null;
    return (
      <DograjScreenAtlas
        instruments={orderInstruments(profileInstruments)}
        instrument={instrument}
        onPickInstrument={setInstrument}
        onBack={() => {
          again();
          onBack();
        }}
        baseKind={baseKind}
        onBaseKind={setBaseKind}
        setup={setup}
        onSetup={setSetup}
        view={view}
        running={running}
        finished={atlasFinished}
        baseTitle={baseKind === 'track' && chosenTrack ? chosenTrack.title : DEFAULT_PIECE.title}
        selectedTrackTitle={baseKind === 'track' && chosenTrack ? chosenTrack.title : null}
        tracks={tracks}
        takes={takes}
        takesOver={(id) => takes.filter((t) => t.base.kind === 'track' && t.base.trackId === id).length}
        trackId={trackId}
        onSelectTrack={setTrackId}
        confirmingTrack={confirmingTrack}
        onAskDeleteTrack={setConfirmingTrack}
        onKeepTrack={() => setConfirmingTrack(null)}
        onDeleteTrack={removeTrack}
        importing={importing}
        importError={importError}
        onFile={(event) => void pickFile(event)}
        confirming={confirming}
        onAskDelete={setConfirming}
        onKeep={() => setConfirming(null)}
        onDelete={remove}
        playing={playing}
        playFailed={playFailed}
        onListen={listen}
        loadAudio={(id) => takeStore.loadAudio(id)}
        shareState={(id) => (exporting?.id === id ? exporting : null)}
        onPrepareShare={prepareExport}
        onSendShare={sendExport}
        onRecord={record}
        onStop={() => session?.stop()}
        onAgain={again}
      />
    );
  }

  if (!instrument) {
    return (
      <section aria-labelledby="dograj-title" className="flex w-full max-w-sm flex-col items-center gap-5">
        <h1 id="dograj-title" className="text-4xl font-extrabold">
          {TITLE}
        </h1>
        <p className="text-2xl font-semibold">{CHOOSE_INSTRUMENT}</p>
        <div className="grid w-full grid-cols-2 gap-3">
          {orderInstruments(profileInstruments).map((choice) => (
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
        <button type="button" onClick={onBack} className={bigButton}>
          {BACK}
        </button>
      </section>
    );
  }

  // A take ended before it began (result null) is a cancel: back to the setup view.
  const finished =
    view !== null &&
    !running &&
    view.phase !== 'mic-failed' &&
    view.phase !== 'prepare-failed' &&
    !(view.phase === 'done' && view.result === null);
  const showControls = !finished;
  const locked = running;
  const selectedTrack = tracks.find((item) => item.id === trackId) ?? null;

  return (
    <section aria-labelledby="dograj-title" className="flex w-full max-w-sm flex-col items-center gap-4">
      <header className="poster-screen-header">
        {!running && (
          <button type="button" className="poster-back" aria-label={BACK} onClick={() => { again(); onBack(); }}>←</button>
        )}
        <h1 id="dograj-title" className="text-3xl">
          {TITLE}{baseKind === 'track' && selectedTrack ? `: ${selectedTrack.title}` : ''}
        </h1>
      </header>

      {showControls && (
        <>
          <div className="dograj-source w-full">
            <p className="mb-2 font-bold">{BASE_CHOICE}</p>
            <div role="radiogroup" aria-label={BASE_CHOICE} className="grid w-full grid-cols-2 gap-2">
              {(
                [
                  ['backing', BASE_BACKING],
                  ['track', BASE_TRACK],
                ] as const
              ).map(([kind, label]) => {
                const selected = baseKind === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    disabled={locked}
                    onClick={() => setBaseKind(kind)}
                    className={`min-h-14 rounded-2xl border-2 px-2 text-xl font-semibold disabled:opacity-40 ${
                      selected ? 'border-poster-highlight bg-poster-yellow text-poster-on-paper' : 'border-poster-line bg-poster-surface'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="poster-panel dograj-tracks">
            <div>
              <strong>{baseKind === 'backing' ? 'Podkład' : BASE_TRACK}</strong>
              <span>{baseKind === 'backing'
                ? `${findStyle(setup.styleId).label} · ${tempoLabel(setup.bpm)} · ${keyName(setup.key)}`
                : selectedTrack?.title ?? 'Wybierz nagranie'}</span>
              <i aria-hidden="true" className="dograj-track-wave" />
            </div>
            <div>
              <strong>Ty · {instrument.name}</strong>
              <span>{view?.phase === 'recording' ? 'Trwa nagrywanie' : 'Ścieżka instrumentu'}</span>
              <i
                aria-hidden="true"
                className="dograj-track-input"
                data-recording={view?.phase === 'recording'}
              />
            </div>
          </div>
          {baseKind === 'backing' && (
            <>
              <div role="radiogroup" aria-label={STYLE_LABEL} className="grid w-full grid-cols-3 gap-2">
                {STYLES.map((style) => {
                  const selected = setup.styleId === style.id;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={locked}
                      onClick={() => setSetup({ ...setup, styleId: style.id })}
                      className={`min-h-14 rounded-2xl border-2 px-2 text-xl font-semibold disabled:opacity-40 ${
                        selected ? 'border-poster-highlight bg-poster-yellow text-poster-on-paper' : 'border-poster-line bg-poster-surface'
                      }`}
                    >
                      {style.label}
                    </button>
                  );
                })}
              </div>
              <Stepper
                label={TEMPO_LABEL}
                value={tempoLabel(setup.bpm)}
                downLabel={SLOWER}
                upLabel={FASTER}
                onDown={() => setSetup({ ...setup, bpm: clampBpm(setup.bpm - BPM_STEP) })}
                onUp={() => setSetup({ ...setup, bpm: clampBpm(setup.bpm + BPM_STEP) })}
                downDisabled={locked || setup.bpm <= MIN_BPM}
                upDisabled={locked || setup.bpm >= MAX_BPM}
              />
              <Stepper
                label={KEY_LABEL}
                value={keyName(setup.key)}
                downLabel={KEY_DOWN}
                upLabel={KEY_UP}
                onDown={() => setSetup({ ...setup, key: clampKey(setup.key - 1) })}
                onUp={() => setSetup({ ...setup, key: clampKey(setup.key + 1) })}
                downDisabled={locked || setup.key <= MIN_KEY}
                upDisabled={locked || setup.key >= MAX_KEY}
              />
            </>
          )}
          {baseKind === 'track' && (
            <section aria-labelledby="tracks-title" className="flex w-full flex-col gap-3">
              <h2 id="tracks-title" className="text-xl font-extrabold">
                {TRACKS_TITLE}
              </h2>
              {tracks.length === 0 && <p className="text-lg">{NO_TRACKS}</p>}
              <div role="radiogroup" aria-labelledby="tracks-title" className="flex flex-col gap-2">
                {tracks.map((item) => {
                  const selected = trackId === item.id;
                  const takesOver = takes.filter((t) => t.base.kind === 'track' && t.base.trackId === item.id).length;
                  return (
                    <div key={item.id} className="flex flex-col gap-2">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          disabled={locked}
                          onClick={() => setTrackId(item.id)}
                          className={`min-h-14 flex-1 rounded-2xl border-2 px-3 text-left text-lg font-semibold disabled:opacity-40 ${
                            selected ? 'border-poster-highlight bg-poster-yellow text-poster-on-paper' : 'border-poster-line bg-poster-surface'
                          }`}
                        >
                          {item.title} · {takeLength(item.durationMs)}
                        </button>
                        <button
                          type="button"
                          aria-label={DELETE_TRACK_LABEL(item.title)}
                          disabled={locked}
                          onClick={() => setConfirmingTrack(item.id)}
                          className={bigButton}
                        >
                          {DELETE}
                        </button>
                      </div>
                      {confirmingTrack === item.id && (
                        <div role="group" aria-label={DELETE_TRACK_LABEL(item.title)} className="flex flex-col gap-2">
                          <p className="text-lg">{deleteTrackConfirm(takesOver)}</p>
                          <div className="flex gap-2">
                            <button type="button" onClick={() => removeTrack(item.id)} className={bigButton}>
                              {DELETE_CONFIRM}
                            </button>
                            <button type="button" onClick={() => setConfirmingTrack(null)} className={bigButton}>
                              {DELETE_KEEP}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                data-testid="track-file"
                tabIndex={-1}
                aria-hidden="true"
                className="hidden"
                onChange={(event) => void pickFile(event)}
              />
              <button
                type="button"
                disabled={importing || locked}
                onClick={() => fileInputRef.current?.click()}
                className={bigButton}
              >
                {importing ? LOADING_TRACK : LOAD_TRACK}
              </button>
              {importError && (
                <p role="alert" className="text-lg">
                  {IMPORT_ERRORS[importError]}
                </p>
              )}
            </section>
          )}
            </>
      )}

      {running && view && (
        <>
          <div role="status" className="flex flex-col items-center gap-1 text-2xl font-extrabold">
            {view.phase === 'preparing' && <p>{PREPARING}</p>}
            {view.phase === 'count-in' && <p>{baseKind === 'track' ? TRACK_COUNT_IN : COUNT_IN}</p>}
            {view.phase === 'recording' && <p data-testid="timer">{timerLabel(view.elapsedMs)}</p>}
            {view.phase === 'finishing' && <p>{FINISHING}</p>}
          </div>
          <button
            type="button"
            onClick={() => session?.stop()}
            disabled={view.phase === 'finishing'}
            className={primaryButton}
          >
            {STOP_RECORDING}
          </button>
        </>
      )}

      {view?.phase === 'mic-failed' && (
        <p role="alert" className="text-xl">
          {micFailedMessage(view.micError ?? 'other')}
        </p>
      )}

      {view?.phase === 'prepare-failed' && (
        <p role="alert" className="text-xl">
          {PREPARE_FAILED}
        </p>
      )}

      {finished && view && (
        <>
          <div role="status" className="flex flex-col items-center gap-2 text-xl">
            {view.result === 'saved' && <p>{SAVED}</p>}
            {view.result === 'too-short' && <p>{TOO_SHORT}</p>}
          </div>
          {view.result === 'save-failed' && (
            <p role="alert" className="text-xl">
              {SAVE_FAILED}
            </p>
          )}
          {view.take && view.pcm && (
            <button
              type="button"
              onClick={() => listen('current', view.take as Take, () => Promise.resolve(view.pcm))}
              className={primaryButton}
            >
              {playing === 'current' ? STOP_LISTENING : LISTEN}
            </button>
          )}
          {view.take &&
            view.pcm &&
            shareControl('current', view.take, () => Promise.resolve(view.pcm), bigButton)}
          <button type="button" onClick={again} className={view.take ? bigButton : primaryButton}>
            {AGAIN}
          </button>
        </>
      )}

      {!running && !finished && (
        <button
          type="button"
          onClick={record}
          disabled={baseKind === 'track' && !selectedTrack}
          className="dograj-record"
        >
          {RECORD}
        </button>
      )}
      {!running && !finished && <p className="dograj-headphones">{HEADPHONES_TIP}</p>}

      {playFailed && (
        <p role="alert" className="text-xl">
          {PLAY_FAILED}
        </p>
      )}

      {!running && !finished && (
        <section aria-labelledby="takes-title" className="flex w-full flex-col gap-3">
          <h2 id="takes-title" className="text-2xl font-extrabold">
            {TAKES_TITLE}
          </h2>
          {takes.length === 0 && <p className="text-lg">{NO_TAKES}</p>}
          <ul className="flex flex-col gap-3">
            {takes.map((take) => (
              <li key={take.id} className="poster-panel dograj-take flex flex-col gap-2">
                <p className="text-lg">
                  {take.base.kind === 'backing'
                    ? takeSummary(
                        new Date(take.createdAt).toLocaleDateString('pl-PL'),
                        findStyle(take.base.styleId).label,
                        take.base.bpm,
                        take.instrument,
                      )
                    : trackTakeSummary(
                        new Date(take.createdAt).toLocaleDateString('pl-PL'),
                        take.base.title,
                        take.instrument,
                      )}{' '}
                  · {takeLength(take.durationMs)}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => listen(take.id, take, () => takeStore.loadAudio(take.id))}
                    className={bigButton}
                  >
                    {playing === take.id ? STOP_LISTENING : LISTEN}
                  </button>
                  {shareControl(take.id, take, () => takeStore.loadAudio(take.id), bigButton)}
                  {confirming === take.id ? (
                    <>
                      <button type="button" onClick={() => remove(take.id)} className={bigButton}>
                        {DELETE_CONFIRM}
                      </button>
                      <button type="button" onClick={() => setConfirming(null)} className={bigButton}>
                        {DELETE_KEEP}
                      </button>
                    </>
                  ) : (
                    <button type="button" onClick={() => setConfirming(take.id)} className={bigButton}>
                      {DELETE}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

    </section>
  );
}
