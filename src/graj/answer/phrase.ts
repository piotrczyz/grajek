/**
 * The phrase the app plays in a "call" bar of the answer game: a short run of
 * notes that fit the chord sounding at each note. Pure: the randomness is
 * injected, so tests are deterministic.
 */
import { STEPS_PER_BEAT } from '../repertoire/index.ts';
import { SCALES } from '../hints/scales.ts';
import { chordAt, stepsPerBar, type NoteEvent, type SequenceConfig } from '../music/sequencer.ts';
import { rootPitchClass } from '../music/theory.ts';
import { RHYTHMS } from './rhythms.ts';

/** The lead voice lives in this MIDI window, above the pad voicing. */
export const LEAD_LOW = 67;
export const LEAD_HIGH = 79;
export const LEAD_VELOCITY = 0.1;

const mod = (n: number, m: number) => ((n % m) + m) % m;

function pick<T>(items: readonly T[], random: () => number): T {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))];
}

/** MIDI notes inside the lead window whose pitch class is root + one of the offsets. */
function candidates(root: number, offsets: readonly number[]): number[] {
  const classes = offsets.map((offset) => mod(root + offset, 12));
  const notes: number[] = [];
  for (let midi = LEAD_LOW; midi <= LEAD_HIGH; midi += 1) {
    if (classes.includes(midi % 12)) notes.push(midi);
  }
  return notes;
}

function build(config: SequenceConfig, barStartStep: number, random: () => number): Map<number, NoteEvent[]> {
  const perBar = stepsPerBar(config.piece);
  const rhythm = pick(RHYTHMS, random).filter((step) => step < perBar);
  const phrase = new Map<number, NoteEvent[]>();
  let previous: number | null = null;
  rhythm.forEach((step, index) => {
    const chord = chordAt(config, barStartStep + step);
    const root = rootPitchClass(chord.degree, config.key);
    const { tones, scale } = SCALES[chord.quality];
    const last = index === rhythm.length - 1;
    let options = candidates(root, last ? tones : scale);
    if (previous !== null) {
      const near = options.filter((midi) => Math.abs(midi - (previous as number)) <= 5);
      if (near.length > 0) options = near;
    }
    const midi = pick(options, random);
    previous = midi;
    const next = index + 1 < rhythm.length ? rhythm[index + 1] : perBar;
    const steps = Math.min(2, next - step);
    phrase.set(step, [
      {
        voice: 'lead',
        midi,
        offsetBeats: 0,
        durationBeats: steps / STEPS_PER_BEAT,
        velocity: LEAD_VELOCITY,
      },
    ]);
  });
  return phrase;
}

const signature = (phrase: Map<number, NoteEvent[]>) =>
  [...phrase].map(([step, events]) => `${step}:${events[0].midi}`).join(',');

/**
 * Lead events of one bar, keyed by step in the bar. Every note belongs to the
 * chord tones or the hint scale of the chord sounding at its step, and the last
 * note is a chord tone. When `previous` is given the result differs from it.
 */
export function phraseForBar(
  config: SequenceConfig,
  barStartStep: number,
  random: () => number,
  previous?: Map<number, NoteEvent[]> | null,
): Map<number, NoteEvent[]> {
  let phrase = build(config, barStartStep, random);
  if (previous) {
    for (let attempt = 0; attempt < 8 && signature(phrase) === signature(previous); attempt += 1) {
      phrase = build(config, barStartStep, random);
    }
  }
  return phrase;
}
