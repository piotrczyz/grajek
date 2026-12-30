// "Moje utwory" (#utwory): the player photographs sheet music, checks what was
// read, keeps the piece on the phone and plays along with it. Opened only by a
// link for now: photos from children wait for the legal answer (O1).
import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { checkInstruments } from '../melodia/melodyCheck.ts';
import { createIndexedDbProfileStore, type ProfileStore } from '../profile/index.ts';
import { useUnsavedWork } from '../pwa/index.ts';
import * as copy from './copy.ts';
import { parseMusicXml } from './musicxml.ts';
import type { Piece } from './piece.ts';
import { PieceEditor } from './PieceEditor.tsx';
import { PiecePlayer } from './PiecePlayer.tsx';
import { createIndexedDbPieceStore, type PieceStore } from './pieceStore.ts';
import { preparePhoto, ReadError, readPhoto, type ReadErrorKind } from './readPhoto.ts';

type View =
  | { kind: 'list' }
  | { kind: 'reading' }
  | { kind: 'edit'; piece: Piece; isNew: boolean }
  | { kind: 'play'; piece: Piece };

interface PiecesScreenProps {
  onBack: () => void;
  store?: PieceStore;
  profileStore?: ProfileStore;
}

export default function PiecesScreen({ onBack, store: injected, profileStore: injectedProfile }: PiecesScreenProps) {
  const [store] = useState(() => injected ?? createIndexedDbPieceStore());
  const [profileStore] = useState(() => injectedProfile ?? createIndexedDbProfileStore());
  const [profileInstruments, setProfileInstruments] = useState<string[]>([]);
  const [pieces, setPieces] = useState<Piece[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [view, setView] = useState<View>({ kind: 'list' });
  const [error, setError] = useState<ReadErrorKind | null>(null);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const reading = useRef<AbortController | null>(null);

  useUnsavedWork(view.kind === 'reading');

  const reload = useCallback(
    () => store.list().then((rows) => { setPieces(rows); setLoadFailed(false); }, () => setLoadFailed(true)),
    [store],
  );

  useEffect(() => {
    void reload();
    profileStore.load().then(
      (profile) => setProfileInstruments(profile?.instruments.map((i) => i.name) ?? []),
      () => {}, // a failed load only loses the ordering
    );
    return () => reading.current?.abort();
  }, [profileStore, reload]);

  useEffect(() => {
    const scroller = document.querySelector('.poster-app');
    if (scroller) scroller.scrollTop = 0;
  }, [view.kind]);

  const read = async (file: Blob) => {
    const abort = new AbortController();
    reading.current = abort;
    setPhoto(file);
    setError(null);
    setView({ kind: 'reading' });
    try {
      const xml = await readPhoto(await preparePhoto(file), abort.signal);
      const found = parseMusicXml(xml);
      if (!found) throw new ReadError('no-notes');
      if (abort.signal.aborted) return;
      const piece: Piece = {
        ...found,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        instrument: checkInstruments(profileInstruments)[0].name,
      };
      setPhoto(null);
      setView({ kind: 'edit', piece, isNew: true });
    } catch (reason) {
      if (abort.signal.aborted) return;
      setError(reason instanceof ReadError ? reason.kind : 'failed');
      setView({ kind: 'list' });
    }
  };

  const onPhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // the same photo can be chosen again
    if (file) void read(file);
  };
  const toList = () => {
    void reload();
    setView({ kind: 'list' });
  };

  if (view.kind === 'edit') {
    return (
      <PieceEditor
        piece={view.piece}
        isNew={view.isNew}
        profileInstruments={profileInstruments}
        onSave={async (piece) => {
          await store.save(piece);
          void reload();
          setView({ kind: 'play', piece });
        }}
        onClose={() => (view.isNew ? toList() : setView({ kind: 'play', piece: view.piece }))}
      />
    );
  }
  if (view.kind === 'play') {
    return (
      <PiecePlayer
        piece={view.piece}
        onEdit={() => setView({ kind: 'edit', piece: view.piece, isNew: false })}
        onDelete={async () => {
          await store.remove(view.piece.id);
          toList();
        }}
        onClose={toList}
      />
    );
  }

  return (
    <section aria-labelledby="pieces-title" className="flex w-full max-w-md flex-col gap-4">
      <header className="poster-screen-header">
        <button type="button" className="poster-back" aria-label={copy.BACK} onClick={onBack}>←</button>
        <h1 id="pieces-title">{copy.TITLE}</h1>
      </header>

      {view.kind === 'reading' ? (
        <div role="status" className="poster-panel piece-reading">
          <div className="piece-reading-notes" aria-hidden="true"><i /><i /><i /><i /></div>
          <strong>{copy.READING}</strong>
          <p>{copy.READING_NOTE}</p>
          <button
            type="button"
            className="poster-button"
            onClick={() => {
              reading.current?.abort();
              setView({ kind: 'list' });
            }}
          >
            {copy.CANCEL}
          </button>
        </div>
      ) : (
        <>
          {pieces?.length === 0 && <p>{copy.EMPTY}</p>}
          {error && (
            <div role="alert" className="piece-warning grid gap-2">
              <p>{copy.READ_ERROR_TEXT[error]}</p>
              {photo && (error === 'offline' || error === 'failed' || error === 'unavailable') && (
                <button type="button" className="poster-button" onClick={() => void read(photo)}>{copy.TRY_AGAIN}</button>
              )}
            </div>
          )}
          <label className="poster-action piece-file">
            {copy.TAKE_PHOTO}
            <input type="file" accept="image/*" capture="environment" onChange={onPhoto} />
          </label>
          <label className="poster-button piece-file">
            {copy.CHOOSE_PHOTO}
            <input type="file" accept="image/*" onChange={onPhoto} />
          </label>
          <div className="grid gap-1 text-sm text-poster-muted">
            <p>{copy.PHOTO_TIP}</p>
            <p>{copy.PHOTO_PRIVACY}</p>
          </div>

          {loadFailed && <p role="alert" className="piece-warning">{copy.LOAD_FAILED}</p>}
          {pieces !== null && pieces.length > 0 && (
            <section aria-labelledby="pieces-saved" className="grid gap-2">
              <h2 id="pieces-saved" className="text-xl">{copy.YOUR_PIECES}</h2>
              <ul className="grid gap-3">
                {pieces.map((piece) => (
                  <li key={piece.id}>
                    <button type="button" className="poster-panel piece-row" onClick={() => setView({ kind: 'play', piece })}>
                      <strong>{piece.title}</strong>
                      <span>{piece.instrument}, {piece.beats}/{piece.beatType}, {copy.barsText(piece.bars.length)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <details className="text-sm text-poster-muted">
            <summary className="min-h-11 content-center font-semibold">{copy.CREDITS_TITLE}</summary>
            {copy.CREDITS.map((line) => <p key={line} lang="en" className="mt-1">{line}</p>)}
          </details>
        </>
      )}
    </section>
  );
}
