/**
 * Reads the MusicXML of the sheet music reader (services/nuty) into one melody
 * line: the first part, its upper staff and first voice, the top note of a
 * chord. Everything else on the page is left out.
 */
import { itemTicks, STEPS, TICKS_PER_QUARTER, VALUES, writtenMidi, type Bar, type Item, type Pitch, type Piece, type Step } from './piece.ts';

export type ReadPiece = Pick<Piece, 'title' | 'beats' | 'beatType' | 'fifths' | 'clef' | 'bars'>;

const TYPE_VALUES: Record<string, Item['value']> = {
  whole: 'w', half: 'h', quarter: 'q', eighth: '8', '16th': '16', '32nd': '32',
};
const MAX_TITLE = 60;

const text = (node: Element | null, selector: string): string => node?.querySelector(selector)?.textContent?.trim() ?? '';
function number(node: Element | null, selector: string, fallback: number): number {
  const value = Number.parseFloat(text(node, selector));
  return Number.isFinite(value) ? value : fallback;
}

/** The longest plain values that add up to `ticks`. */
function split(ticks: number): Pick<Item, 'value' | 'dots'>[] {
  const parts: Pick<Item, 'value' | 'dots'>[] = [];
  let left = ticks;
  while (left >= 6) {
    const next = VALUES.flatMap((value) => ([1, 0] as const).map((dots) => ({ value, dots }))).find((v) => itemTicks(v) <= left);
    if (!next) break;
    parts.push(next);
    left -= itemTicks(next);
  }
  return parts;
}

function pitchOf(note: Element): Pitch | null {
  const step = text(note, 'pitch > step') as Step;
  if (!STEPS.includes(step)) return null;
  return {
    step,
    alter: Math.max(-2, Math.min(2, Math.round(number(note, 'pitch > alter', 0)))),
    octave: Math.round(number(note, 'pitch > octave', 4)),
  };
}

function readNote(note: Element, divisions: number): Item[] {
  const pitch = pitchOf(note);
  const tie = pitch !== null && note.querySelector('tie[type="start"], tied[type="start"]') !== null;
  const value = TYPE_VALUES[text(note, 'type')];
  if (value) {
    const triplet = number(note, 'time-modification > actual-notes', 1) === 3;
    const dots = Math.min(2, note.querySelectorAll('dot').length) as Item['dots'];
    return [{ pitch, value, dots, ...(triplet && { triplet }), ...(tie && { tie }) }];
  }
  const parts = split((number(note, 'duration', 0) / divisions) * TICKS_PER_QUARTER);
  return parts.map((part, i) => ({ pitch, ...part, ...(pitch && (tie || i < parts.length - 1) && { tie: true }) }));
}

/** Null when the document holds no notes. */
export function parseMusicXml(xml: string): ReadPiece | null {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const part = doc.querySelector('part');
  if (doc.querySelector('parsererror') || !part) return null;

  let divisions = 1;
  const bars: Bar[] = [];
  for (const measure of part.querySelectorAll('measure')) {
    const bar: Bar = [];
    for (const node of measure.children) {
      if (node.tagName === 'attributes') divisions = number(node, 'divisions', divisions) || 1;
      if (node.tagName !== 'note' || node.querySelector('grace')) continue;
      if (number(node, 'staff', 1) !== 1 || (text(node, 'voice') || '1') !== '1') continue;
      if (node.querySelector('chord')) {
        const pitch = pitchOf(node);
        const last = bar.at(-1);
        if (last?.pitch && pitch && writtenMidi(pitch) > writtenMidi(last.pitch)) last.pitch = pitch;
        continue;
      }
      bar.push(...readNote(node, divisions));
    }
    if (bar.length > 0) bars.push(bar);
  }
  if (!bars.some((bar) => bar.some((item) => item.pitch))) return null;

  const first = part.querySelector('attributes');
  const beatType = number(first, 'time > beat-type', 4);
  return {
    title: (text(doc.documentElement, 'work-title') || text(doc.documentElement, 'movement-title')).slice(0, MAX_TITLE),
    beats: Math.max(1, Math.round(number(first, 'time > beats', 4))),
    beatType: [2, 4, 8].includes(beatType) ? beatType : 4,
    fifths: Math.max(-7, Math.min(7, Math.round(number(first, 'key > fifths', 0)))),
    clef: text(first, 'clef > sign') === 'F' ? 'bass' : 'treble',
    bars,
  };
}
