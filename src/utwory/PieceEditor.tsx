import { useId, useState } from 'react';
import { checkInstruments } from '../melodia/melodyCheck.ts';
import { useUnsavedWork } from '../pwa/index.ts';
import * as copy from './copy.ts';
import {
  addAfter,
  addBarAfter,
  changeItem,
  itemAt,
  keyAlter,
  movePitch,
  pitchName,
  places,
  removeItem,
  VALUES,
  wrongBars,
  type Item,
  type Piece,
  type Pitch,
  type Place,
} from './piece.ts';
import { Score } from './Score.tsx';
import { usePlayer } from './usePlayer.ts';

const METERS = ['2/4', '3/4', '4/4', '2/2', '3/8', '6/8', '9/8', '12/8', '5/4'];
const LISTEN_BPM = 80;
const EDITOR_VALUES = VALUES.filter((value) => value !== '32');

interface PieceEditorProps {
  piece: Piece;
  /** A piece just read from a photo, not saved yet. */
  isNew: boolean;
  profileInstruments: string[];
  onSave: (piece: Piece) => Promise<void>;
  onClose: () => void;
}

export function PieceEditor({ piece: original, isNew, profileInstruments, onSave, onClose }: PieceEditorProps) {
  const [piece, setPiece] = useState(original);
  const [history, setHistory] = useState<Piece[]>([]);
  const [selected, setSelected] = useState<Place | null>(null);
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useState<'idle' | 'busy' | 'failed'>('idle');
  const player = usePlayer();
  const id = useId();

  const changed = isNew || piece !== original;
  useUnsavedWork(changed);

  const all = places(piece);
  const at = selected ? all.findIndex((p) => p.bar === selected.bar && p.item === selected.item) : -1;
  const item = itemAt(piece, selected);
  const wrong = wrongBars(piece);
  const instruments = checkInstruments(profileInstruments);
  const meters = METERS.includes(`${piece.beats}/${piece.beatType}`) ? METERS : [...METERS, `${piece.beats}/${piece.beatType}`];

  const edit = (next: Piece, place: Place | null = selected) => {
    player.stop();
    setHistory((old) => [...old, piece]);
    setPiece(next);
    const left = places(next);
    setSelected(place && !itemAt(next, place) ? (left[Math.min(at, left.length - 1)] ?? null) : place);
  };
  const change = (patch: Partial<Item>) => {
    if (selected) edit(changeItem(piece, selected, patch));
  };
  const undo = () => {
    const last = history.at(-1);
    if (!last) return;
    player.stop();
    setPiece(last);
    setHistory(history.slice(0, -1));
    if (selected && !itemAt(last, selected)) setSelected(null);
  };
  /** The nearest note before (or after) gives a rest its pitch. */
  const nearbyPitch = (): Pitch => {
    const before = all.slice(0, at).reverse().concat(all.slice(at + 1));
    const found = before.map((p) => itemAt(piece, p)?.pitch).find((pitch) => pitch);
    return found ?? (piece.clef === 'bass' ? { step: 'D', octave: 3, alter: keyAlter(piece.fifths, 'D') } : { step: 'B', octave: 4, alter: keyAlter(piece.fifths, 'B') });
  };

  const back = () => {
    player.stop();
    if (changed) setAsking(true);
    else onClose();
  };
  const save = async () => {
    player.stop();
    setSaving('busy');
    try {
      await onSave({ ...piece, title: piece.title.trim() || copy.DEFAULT_NAME });
    } catch {
      setSaving('failed');
    }
  };
  const listen = () =>
    player.start(piece, { bpm: LISTEN_BPM, melody: true, metronome: false, countIn: false, fromBar: selected?.bar ?? 0 });

  return (
    <section aria-labelledby={`${id}-title`} className="flex w-full max-w-md flex-col gap-4">
      <header className="poster-screen-header">
        <button type="button" className="poster-back" aria-label={copy.BACK} onClick={back}>←</button>
        <h1 id={`${id}-title`}>{isNew ? copy.CHECK_TITLE : copy.EDIT_TITLE}</h1>
      </header>

      {asking && (
        <div role="alertdialog" aria-label={copy.DISCARD_QUESTION} className="poster-panel grid gap-3">
          <p className="font-bold">{copy.DISCARD_QUESTION}</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="poster-button" onClick={onClose}>{copy.DISCARD}</button>
            <button type="button" className="poster-button" autoFocus onClick={() => setAsking(false)}>{copy.KEEP_EDITING}</button>
          </div>
        </div>
      )}

      <p>{copy.CHECK_INTRO}</p>
      {wrong.length > 0 && <p role="status" className="piece-warning">{copy.wrongBarsText(wrong)}</p>}

      <section aria-label={copy.STAFF} className="poster-panel piece-page">
        <Score piece={piece} selected={selected} sounding={player.place} onSelect={setSelected} />
      </section>

      {item && selected && (
        <section aria-label={copy.EDITOR} className="poster-panel piece-editor">
          <div className="piece-editor-row">
            <button type="button" className="piece-choice" aria-label={copy.PREVIOUS} disabled={at <= 0} onClick={() => setSelected(all[at - 1])}>←</button>
            <p aria-live="polite">
              <strong>{item.pitch ? pitchName(item.pitch) : copy.REST}</strong>
              <span>{copy.PLACE(selected.bar + 1, selected.item + 1)}</span>
            </p>
            <button type="button" className="piece-choice" aria-label={copy.NEXT} disabled={at >= all.length - 1} onClick={() => setSelected(all[at + 1])}>→</button>
            <button type="button" className="piece-choice" aria-label={copy.LOWER} disabled={!item.pitch} onClick={() => item.pitch && change({ pitch: movePitch(item.pitch, -1, piece.fifths) })}>↓</button>
            <button type="button" className="piece-choice" aria-label={copy.HIGHER} disabled={!item.pitch} onClick={() => item.pitch && change({ pitch: movePitch(item.pitch, 1, piece.fifths) })}>↑</button>
          </div>
          <div className="piece-editor-row piece-editor-marks">
            <div role="radiogroup" aria-label={copy.ALTER} className="contents">
              {copy.ALTERS.map(([alter, label, name]) => (
                <button key={alter} type="button" role="radio" className="piece-choice" aria-label={name} aria-checked={item.pitch?.alter === alter} disabled={!item.pitch} onClick={() => item.pitch && change({ pitch: { ...item.pitch, alter } })}>{label}</button>
              ))}
            </div>
            <button type="button" className="piece-choice" aria-pressed={item.pitch === null} onClick={() => change(item.pitch ? { pitch: null, tie: false } : { pitch: nearbyPitch() })}>{copy.REST}</button>
            <button type="button" className="piece-choice" aria-label={copy.TIE_LABEL} aria-pressed={item.tie === true} disabled={!item.pitch} onClick={() => change({ tie: !item.tie })}>{copy.TIE}</button>
          </div>
          <div role="radiogroup" aria-label={copy.LENGTH} className="piece-lengths">
            {EDITOR_VALUES.map((value) => (
              <button key={value} type="button" role="radio" className="piece-choice" aria-checked={item.value === value && !item.triplet} onClick={() => change({ value, triplet: false })}>{copy.VALUE_NAMES[value]}</button>
            ))}
            <button type="button" className="piece-choice" aria-pressed={item.dots > 0} onClick={() => change({ dots: item.dots > 0 ? 0 : 1 })}>{copy.DOT}</button>
          </div>
          <div className="piece-editor-row piece-editor-actions">
            <button type="button" className="piece-choice" onClick={() => edit(addAfter(piece, selected), { bar: selected.bar, item: selected.item + 1 })}>{copy.ADD}</button>
            <button type="button" className="piece-choice" onClick={() => edit(addBarAfter(piece, selected.bar), { bar: selected.bar + 1, item: 0 })}>{copy.ADD_BAR}</button>
            <button type="button" className="piece-choice" disabled={all.length <= 1} onClick={() => edit(removeItem(piece, selected))}>{copy.REMOVE}</button>
            <button type="button" className="piece-choice" disabled={history.length === 0} onClick={undo}>{copy.UNDO}</button>
          </div>
        </section>
      )}

      {!item && <button type="button" className="poster-button" onClick={() => setSelected(all[0])}>{copy.FROM_FIRST}</button>}

      <button type="button" className="poster-button" onClick={player.playing ? player.stop : listen}>
        {player.playing ? copy.STOP : selected ? copy.LISTEN_FROM(selected.bar + 1) : copy.LISTEN}
      </button>

      <div className="poster-panel piece-fields">
        <label>
          {copy.NAME}
          <input type="text" maxLength={60} value={piece.title} placeholder={copy.DEFAULT_NAME} onChange={(e) => setPiece({ ...piece, title: e.target.value })} />
        </label>
        <label>
          {copy.INSTRUMENT}
          <select value={piece.instrument} onChange={(e) => { player.stop(); setPiece({ ...piece, instrument: e.target.value }); }}>
            {!instruments.some((choice) => choice.name === piece.instrument) && <option value={piece.instrument}>{piece.instrument}</option>}
            {instruments.map((choice) => <option key={choice.name} value={choice.name}>{choice.label}</option>)}
          </select>
        </label>
        <label>
          {copy.METER}
          <select
            value={`${piece.beats}/${piece.beatType}`}
            onChange={(e) => {
              const [beats, beatType] = e.target.value.split('/').map(Number);
              edit({ ...piece, beats, beatType });
            }}
          >
            {meters.map((meter) => <option key={meter}>{meter}</option>)}
          </select>
        </label>
      </div>

      {saving === 'failed' && <p role="alert" className="piece-warning">{copy.SAVE_FAILED}</p>}
      <button type="button" className="poster-action" disabled={saving === 'busy'} onClick={() => void save()}>{copy.SAVE}</button>
    </section>
  );
}
