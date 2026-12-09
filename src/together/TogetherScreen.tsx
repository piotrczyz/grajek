import { useEffect, useRef, useState } from 'react';
import { useDesign } from '../design-choice/index.ts';
import { Stepper } from '../graj/Stepper.tsx';
import { keyName, BPM_STEP, MAX_BPM, MAX_KEY, MIN_BPM, MIN_KEY } from '../graj/music/theory.ts';
import { DEFAULT_PIECE, DEFAULT_STYLE_ID, STYLES, findStyle } from '../graj/repertoire/index.ts';
import {
  BACK,
  barMessage,
  CHORD_LABEL,
  CODE_INVALID,
  CODE_LABEL,
  COPY_LINK,
  ENDED,
  FASTER,
  GETTING_READY,
  HAVE_CODE,
  INTRO,
  JOIN,
  JOINED_NOTE,
  KEY_DOWN,
  KEY_LABEL,
  KEY_UP,
  LINK_COPIED,
  LOCKED_NOTE,
  NEXT_CHORD,
  OWN_ROOM,
  REJOIN,
  SHARE,
  SHARE_FAILED,
  SLOWER,
  START,
  STOP_LABEL,
  STYLE_LABEL,
  TEMPO_LABEL,
  tempoLabel,
  TITLE,
  waitingMessage,
} from './copy.ts';
import { decodeRoom, encodeRoom, roomLink, type RoomSettings } from './roomCode.ts';
import { startTogether, type TogetherSession, type TogetherState } from './session.ts';
import { TogetherAtlasView } from './TogetherScreen.atlas.tsx';

/** How the room link leaves the phone: the system share sheet when there is one, otherwise a copy. */
export interface ShareAction {
  kind: 'share' | 'copy';
  run: (url: string) => Promise<void>;
}

function defaultShare(): ShareAction {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    return { kind: 'share', run: (url) => navigator.share({ title: 'Grajek: Razem', url }) };
  }
  return {
    kind: 'copy',
    async run(url) {
      await navigator.clipboard.writeText(url);
    },
  };
}

interface TogetherScreenProps {
  onBack: () => void;
  /** The code from `#razem/<code>`. */
  initialCode?: string | null;
  start?: typeof startTogether;
  share?: ShareAction;
}

const bigButton =
  'min-h-14 rounded-2xl border-2 border-poster-line bg-poster-surface px-5 text-xl font-semibold disabled:opacity-40';
const primaryButton =
  'poster-action';
/** Settings shown as text: the room of someone else, or the room while it plays. */
function ReadOnlySettings({ room }: { room: RoomSettings }) {
  return (
    <dl className="grid w-full grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-left text-xl">
      <dt className="font-semibold">{STYLE_LABEL}</dt>
      <dd data-testid={`${STYLE_LABEL}-value`} className="font-extrabold">
        {findStyle(room.styleId).label}
      </dd>
      <dt className="font-semibold">{TEMPO_LABEL}</dt>
      <dd data-testid={`${TEMPO_LABEL}-value`} className="font-extrabold">
        {tempoLabel(room.bpm)}
      </dd>
      <dt className="font-semibold">{KEY_LABEL}</dt>
      <dd data-testid={`${KEY_LABEL}-value`} className="font-extrabold">
        {keyName(room.key)}
      </dd>
    </dl>
  );
}

function roomUrl(code: string): string {
  return `${window.location.origin}${window.location.pathname}${roomLink(code)}`;
}

/** Razem: play to the same backing track as the phones around you. Leads only; nothing is listened to or saved. */
export function TogetherScreen({ onBack, initialCode = null, start = startTogether, share }: TogetherScreenProps) {
  const design = useDesign();
  const [shareAction] = useState<ShareAction>(() => share ?? defaultShare());
  const [style, setStyle] = useState(DEFAULT_STYLE_ID);
  const [bpm, setBpm] = useState(() => findStyle(DEFAULT_STYLE_ID).defaultBpm);
  const [key, setKey] = useState(0);
  const [joined, setJoined] = useState<RoomSettings | null>(() => (initialCode ? decodeRoom(initialCode) : null));
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState(() => initialCode !== null && initialCode !== '' && decodeRoom(initialCode) === null);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [session, setSession] = useState<TogetherSession | null>(null);
  const [view, setView] = useState<TogetherState | null>(null);
  const sessionRef = useRef<TogetherSession | null>(null);

  useEffect(() => {
    if (!session) return;
    return session.subscribe(setView);
  }, [session]);

  // Leaving the screen ends a running session: the sound stops.
  useEffect(
    () => () => {
      sessionRef.current?.stop();
    },
    [],
  );

  const room: RoomSettings = joined ?? { pieceId: DEFAULT_PIECE.id, styleId: style, bpm, key };
  const code = encodeRoom(room);

  const begin = () => {
    // Called inside the tap: the audio context needs the gesture (iOS).
    sessionRef.current?.stop();
    const started = start({ room });
    sessionRef.current = started;
    setView(started.state());
    setSession(started);
  };

  const onJoin = () => {
    const decoded = decodeRoom(codeInput);
    if (!decoded) {
      setCodeError(true);
      return;
    }
    setCodeError(false);
    setJoined(decoded);
  };

  const onShare = (action: ShareAction) => {
    setShareNote(null);
    action.run(roomUrl(code)).then(
      () => setShareNote(action.kind === 'copy' ? LINK_COPIED : null),
      (error: unknown) => {
        // Closing the share sheet is not an error.
        if (!(error instanceof DOMException && error.name === 'AbortError')) setShareNote(SHARE_FAILED);
      },
    );
  };

  if (design === 'atlas') {
    const canCopy = shareAction.kind === 'share' && !!navigator.clipboard?.writeText;
    return (
      <TogetherAtlasView
        stage={session && view ? (view.phase === 'ended' ? 'ended' : view.phase === 'waiting' ? 'waiting' : 'playing') : 'setup'}
        code={code}
        onBack={onBack}
        joined={joined}
        style={style}
        bpm={bpm}
        musicKey={key}
        onStyle={setStyle}
        onBpm={setBpm}
        onKey={setKey}
        shareLabel={shareAction.kind === 'share' ? SHARE : COPY_LINK}
        onShare={() => onShare(shareAction)}
        copyLabel={canCopy ? COPY_LINK : undefined}
        onCopy={canCopy ? () => onShare({ kind: 'copy', run: (url) => navigator.clipboard.writeText(url) }) : undefined}
        shareNote={shareNote}
        onStart={begin}
        onOwnRoom={() => setJoined(null)}
        codeInput={codeInput}
        onCodeInput={setCodeInput}
        onJoin={onJoin}
        codeError={codeError}
        startsInMs={view?.startsInMs ?? null}
        chord={view?.chord ?? null}
        nextChord={view?.nextChord ?? null}
        bar={(view?.barInPiece ?? 0) + 1}
        total={DEFAULT_PIECE.bars.length}
        settings={view?.settings ?? null}
        onStop={() => session?.stop()}
      />
    );
  }

  const heading = (
    <header className="poster-screen-header">
      <button type="button" className="poster-back" aria-label={BACK} onClick={onBack}>←</button>
      <h1 id="together-title" className="text-4xl">{TITLE}</h1>
    </header>
  );

  if (session && view) {
    const total = DEFAULT_PIECE.bars.length;
    if (view.phase === 'ended') {
      return (
        <section aria-labelledby="together-title" className="flex w-full max-w-sm flex-col items-center gap-4">
          {heading}
          <p role="status" className="text-xl">
            {ENDED}
          </p>
          <button type="button" onClick={begin} className={primaryButton}>
            {REJOIN}
          </button>
        </section>
      );
    }
    return (
      <section aria-labelledby="together-title" className="flex w-full max-w-sm flex-col items-center gap-4">
        {heading}
        <p className="text-lg">
          {CODE_LABEL}: <span className="font-extrabold">{code}</span>
        </p>
        {view.phase === 'waiting' ? (
          <p role="status" data-testid="waiting" className="text-4xl font-extrabold">
            {view.startsInMs === null ? GETTING_READY : waitingMessage(Math.max(1, Math.ceil(view.startsInMs / 1000)))}
          </p>
        ) : (
          <>
            <div className="flex flex-col items-center">
              <span className="text-lg font-semibold">{CHORD_LABEL}</span>
              <span data-testid="chord" className="text-7xl font-extrabold">
                {view.chord ?? '…'}
              </span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-lg font-semibold">{NEXT_CHORD}</span>
              <span data-testid="next-chord" className="text-4xl font-extrabold">
                {view.nextChord ?? '…'}
              </span>
            </div>
            <p data-testid="bar" className="text-xl font-semibold">
              {barMessage((view.barInPiece ?? 0) + 1, total)}
            </p>
          </>
        )}
        <ReadOnlySettings room={view.settings} />
        <p className="text-base">{LOCKED_NOTE}</p>
        <button type="button" onClick={() => session.stop()} className={primaryButton}>
          {STOP_LABEL}
        </button>
      </section>
    );
  }

  return (
    <section aria-labelledby="together-title" className="flex w-full max-w-sm flex-col items-center gap-4">
      {heading}
      <p className="text-lg">{INTRO}</p>

      <div className="poster-panel room-panel">
        <p className="font-bold">{CODE_LABEL}</p>
        <span data-testid="room-code" className="room-code">
          {code.split('').map((character, index) => <span key={index}>{character}</span>)}
        </span>
        <div className="room-actions">
          <button type="button" onClick={() => onShare(shareAction)} className="poster-button">
            {shareAction.kind === 'share' ? SHARE : COPY_LINK}
          </button>
          {shareAction.kind === 'share' && navigator.clipboard?.writeText && (
            <button type="button" onClick={() => onShare({
              kind: 'copy',
              run: (url) => navigator.clipboard.writeText(url),
            })} className="poster-button">{COPY_LINK}</button>
          )}
        </div>
        {shareNote && <p role="status">{shareNote}</p>}
      </div>

      {joined ? (
        <>
          <ReadOnlySettings room={joined} />
          <p className="text-base">{JOINED_NOTE}</p>
          <button type="button" onClick={() => setJoined(null)} className={bigButton}>
            {OWN_ROOM}
          </button>
        </>
      ) : (
        <>
          <div role="radiogroup" aria-label={STYLE_LABEL} className="grid w-full grid-cols-3 gap-2">
            {STYLES.map((option) => {
              const selected = style === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setStyle(option.id)}
                  className={`min-h-14 rounded-2xl border-2 px-2 text-xl font-semibold ${
                    selected ? 'border-poster-highlight bg-poster-yellow text-poster-on-paper' : 'border-poster-line bg-poster-surface'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
          <Stepper
            label={TEMPO_LABEL}
            value={tempoLabel(bpm)}
            downLabel={SLOWER}
            upLabel={FASTER}
            onDown={() => setBpm(bpm - BPM_STEP)}
            onUp={() => setBpm(bpm + BPM_STEP)}
            downDisabled={bpm <= MIN_BPM}
            upDisabled={bpm >= MAX_BPM}
          />
          <Stepper
            label={KEY_LABEL}
            value={keyName(key)}
            downLabel={KEY_DOWN}
            upLabel={KEY_UP}
            onDown={() => setKey(key - 1)}
            onUp={() => setKey(key + 1)}
            downDisabled={key <= MIN_KEY}
            upDisabled={key >= MAX_KEY}
          />
        </>
      )}

      <button type="button" onClick={begin} className={primaryButton}>
        {START}
      </button>

      {!joined && (
        <form
          className="poster-panel flex w-full flex-col items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            onJoin();
          }}
        >
          <label htmlFor="together-code" className="text-xl font-semibold">
            {HAVE_CODE}
          </label>
          <div className="flex w-full gap-2">
            <input
              id="together-code"
              value={codeInput}
              onChange={(event) => setCodeInput(event.target.value)}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              maxLength={12}
              className="min-h-14 min-w-0 flex-1 rounded-2xl border-2 border-poster-line bg-poster-surface px-4 text-center text-2xl font-extrabold uppercase tracking-widest"
            />
            <button type="submit" className={bigButton}>
              {JOIN}
            </button>
          </div>
        </form>
      )}
      {codeError && (
        <p role="alert" className="text-xl">
          {CODE_INVALID}
        </p>
      )}

    </section>
  );
}
