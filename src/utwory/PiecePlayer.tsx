import { useState } from 'react';
import { useUnsavedWork } from '../pwa/index.ts';
import * as copy from './copy.ts';
import type { Piece } from './piece.ts';
import { Score } from './Score.tsx';
import { usePlayer } from './usePlayer.ts';

const TEMPO = { min: 40, max: 200, step: 5, start: 80 };

interface PiecePlayerProps {
  piece: Piece;
  onEdit: () => void;
  onDelete: () => Promise<void>;
  onClose: () => void;
}

/** The player plays along: the page moves with the metronome, the melody can be switched off. */
export function PiecePlayer({ piece, onEdit, onDelete, onClose }: PiecePlayerProps) {
  const [bpm, setBpm] = useState(TEMPO.start);
  const [melody, setMelody] = useState(true);
  const [metronome, setMetronome] = useState(true);
  const [deleting, setDeleting] = useState<'no' | 'asking' | 'failed'>('no');
  const player = usePlayer();
  useUnsavedWork(player.playing);

  const tempo = (by: number) => setBpm((old) => Math.min(TEMPO.max, Math.max(TEMPO.min, old + by)));
  const remove = () => onDelete().catch(() => setDeleting('failed'));

  return (
    <section aria-labelledby="piece-title" className="flex w-full max-w-md flex-col gap-4">
      <header className="poster-screen-header">
        <button type="button" className="poster-back" aria-label={copy.BACK} onClick={onClose}>←</button>
        <h1 id="piece-title">{piece.title}</h1>
      </header>

      {!player.playing && (
        <div className="grid gap-2">
          <div className="poster-stepper">
            <button type="button" className="poster-button" onClick={() => tempo(-TEMPO.step)} disabled={bpm <= TEMPO.min}>{copy.SLOWER}</button>
            <span aria-live="polite">{copy.TEMPO}<br /><strong>{bpm}</strong></span>
            <button type="button" className="poster-button" onClick={() => tempo(TEMPO.step)} disabled={bpm >= TEMPO.max}>{copy.FASTER}</button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="piece-choice" aria-pressed={melody} onClick={() => setMelody(!melody)}>{copy.WITH_MELODY}</button>
            <button type="button" className="piece-choice" aria-pressed={metronome} onClick={() => setMetronome(!metronome)}>{copy.WITH_METRONOME}</button>
          </div>
        </div>
      )}

      <section aria-label={copy.STAFF} className="poster-panel piece-page">
        <Score piece={piece} sounding={player.place} />
      </section>

      <div className="piece-controls">
        {player.playing ? (
          <>
            <p role="status" className="piece-count" hidden={player.countIn === null}>{copy.COUNT_IN} <strong>{player.countIn}</strong></p>
            <button type="button" className="poster-action" onClick={player.stop}>{copy.STOP}</button>
          </>
        ) : (
          <button type="button" className="poster-action" onClick={() => player.start(piece, { bpm, melody, metronome, countIn: true })}>{copy.PLAY_BUTTON}</button>
        )}
      </div>

      {!player.playing && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="poster-button" onClick={onEdit}>{copy.EDIT}</button>
            <button type="button" className="poster-button" onClick={() => setDeleting('asking')}>{copy.DELETE}</button>
          </div>
          {deleting !== 'no' && (
            <div role="alertdialog" aria-label={copy.DELETE_QUESTION} className="poster-panel grid gap-3">
              <p className="font-bold">{deleting === 'failed' ? copy.DELETE_FAILED : copy.DELETE_QUESTION}</p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="poster-button" onClick={() => void remove()}>{copy.DELETE_YES}</button>
                <button type="button" className="poster-button" autoFocus onClick={() => setDeleting('no')}>{copy.DELETE_NO}</button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
