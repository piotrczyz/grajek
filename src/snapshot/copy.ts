/**
 * Polish text of the snapshot, rendered from stored facts at display time.
 * Only counts, names and ranges: nothing is graded and nothing is coloured.
 * Uncertainty is phrased as the program's limit, never the player's fault.
 */
import { keyName, midiNoteName, pitchClassName } from '../graj/music/theory.ts';
import { minutesWord, playedLabel } from '../played-minutes/copy.ts';
import type { Change, NotesPart, Snapshot, Suggestion, TempoPart } from './types.ts';

export const TITLE = 'Migawka';
export const PROGRAM_NOTE = 'Napisane przez program na Twoim telefonie';
export const LABEL_PLAYED = 'Zagrane';
export const LABEL_TEMPO = 'Tempo';
export const LABEL_NOTES = 'Dźwięki';
export const LABEL_SCALE = 'Skala';
export const LABEL_CHANGE = 'Co się zmieniło';
export const LABEL_SUGGESTION = 'Na następny raz';

export const MINUTES_ONLY = 'Dla tego instrumentu opisuję tylko minuty i tempo.';
export const FIRST_SNAPSHOT = 'To pierwsza migawka';
export const SIMILAR = 'Podobnie jak ostatnio';

const MIN_MINUTES_SHOWN_MS = 60_000;
const MIN_RANGE_SHOWN = 3;
const MAX_NEW_NOTES = 3;
const MOST_USED_SHOWN = 3;

/** Polish plural of "półton": 1 półton, 2-4 półtony, 5-21 półtonów. */
export function semitonesWord(count: number): string {
  if (count === 1) return 'półton';
  const lastTwo = count % 100;
  const last = count % 10;
  if (last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14)) return 'półtony';
  return 'półtonów';
}

export interface SnapshotRows {
  title: string;
  programNote: string;
  rows: { label: string; value: string }[];
  suggestion: { label: string; text: string };
}

function tempoText(tempo: TempoPart): string {
  if (tempo.minBpm === tempo.maxBpm) return `${tempo.mainBpm} BPM`;
  return `${tempo.mainBpm} BPM (od ${tempo.minBpm} do ${tempo.maxBpm})`;
}

function notesText(notes: NotesPart): string {
  if (notes.status === 'minutes-only') return MINUTES_ONLY;
  if (notes.status === 'uncertain') {
    const why = notes.reason === 'too-few-notes' ? 'Rozpoznałem za mało nut.' : 'Dźwięk był dla mnie za niewyraźny.';
    return `Nie rozpoznałem dźwięków wystarczająco pewnie, więc ich nie opisuję. ${why}`;
  }
  const names = notes.pitchClasses.slice(0, MOST_USED_SHOWN).map((entry) => pitchClassName(entry.pc));
  const most = names.length > 0 ? `najczęściej ${names.join(', ')}; ` : '';
  return `${most}zakres od ${midiNoteName(notes.lowMidi)} do ${midiNoteName(notes.highMidi)}`;
}

/** Relative minor by major tonic (C = 0), spelled as a musician writes it. */
const RELATIVE_MINOR = ['a', 'b', 'h', 'c', 'cis', 'd', 'dis', 'e', 'f', 'fis', 'g', 'gis'];

/** "C-dur (a-moll)": relative keys share their notes, so both are named. */
export function scaleText(tonic: number): string {
  return `${keyName(tonic)} (${RELATIVE_MINOR[tonic % 12]}-moll)`;
}

function changeText(change: Change | null): string {
  if (!change) return FIRST_SNAPSHOT;
  const parts: string[] = [];
  const minutes = Math.round(Math.abs(change.playedMsDelta) / 60_000);
  if (Math.abs(change.playedMsDelta) >= MIN_MINUTES_SHOWN_MS && minutes >= 1) {
    parts.push(`${change.playedMsDelta > 0 ? 'więcej' : 'mniej'} grania o ${minutes} ${minutesWord(minutes)}`);
  }
  if (change.tempoDeltaBpm !== 0) {
    parts.push(`tempo ${change.tempoDeltaBpm > 0 ? 'szybsze' : 'wolniejsze'} o ${Math.abs(change.tempoDeltaBpm)} BPM`);
  }
  if (change.newPitchClasses.length > 0) {
    const names = change.newPitchClasses.slice(0, MAX_NEW_NOTES).map(pitchClassName);
    parts.push(`${names.length === 1 ? 'nowy dźwięk' : 'nowe dźwięki'}: ${names.join(', ')}`);
  }
  if (change.rangeDeltaSemitones !== null && Math.abs(change.rangeDeltaSemitones) >= MIN_RANGE_SHOWN) {
    const size = Math.abs(change.rangeDeltaSemitones);
    parts.push(`zakres ${change.rangeDeltaSemitones > 0 ? 'szerszy' : 'węższy'} o ${size} ${semitonesWord(size)}`);
  }
  if (parts.length === 0) return SIMILAR;
  const text = parts.join('; ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function suggestionText(suggestion: Suggestion, snapshot: Snapshot): string {
  switch (suggestion.id) {
    case 'closer-to-phone':
      return 'Ustaw telefon bliżej instrumentu i zadbaj o ciszę w pokoju. Wtedy łatwiej rozpoznam dźwięki.';
    case 'play-longer':
      return 'Spróbuj zagrać dłużej niż 2 minuty. Wtedy migawka powie więcej.';
    case 'add-scale-note': {
      const scale = snapshot.notes.status === 'described' && snapshot.notes.scale ? snapshot.notes.scale : null;
      const note = pitchClassName(suggestion.pc ?? 0);
      return scale
        ? `Spróbuj dodać dźwięk ${note} ze skali ${keyName(scale.tonic)}. Dziś go nie było.`
        : `Spróbuj dodać dźwięk ${note}. Dziś go nie było.`;
    }
    case 'other-tempo':
      return `Spróbuj zagrać z podkładem w tempie ${suggestion.bpm ?? snapshot.tempo.mainBpm} BPM.`;
    case 'other-style':
      return 'Spróbuj zagrać z podkładem w innym stylu.';
  }
}

/** Rows for the card, from a stored snapshot and the minutes played. */
export function snapshotRows(snapshot: Snapshot, playedMs: number): SnapshotRows {
  const rows = [
    { label: LABEL_PLAYED, value: playedLabel(playedMs) },
    { label: LABEL_TEMPO, value: tempoText(snapshot.tempo) },
    { label: LABEL_NOTES, value: notesText(snapshot.notes) },
  ];
  if (snapshot.notes.status === 'described' && snapshot.notes.scale) {
    rows.push({ label: LABEL_SCALE, value: scaleText(snapshot.notes.scale.tonic) });
  }
  rows.push({ label: LABEL_CHANGE, value: changeText(snapshot.change) });
  return {
    title: TITLE,
    programNote: PROGRAM_NOTE,
    rows,
    suggestion: { label: LABEL_SUGGESTION, text: suggestionText(snapshot.suggestion, snapshot) },
  };
}
