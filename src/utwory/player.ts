/**
 * Plays a piece: a counted-in bar, then the melody and the metronome on the
 * AudioContext clock, with the place on the page reported as it is reached.
 */
import { createBackingOutput, playEvent } from '../graj/audio/voices.ts';
import { barTicks, beatTicks, itemTicks, meterTicks, transpositionOf, writtenMidi, type Piece, type Place } from './piece.ts';

export interface TimedNote {
  place: Place;
  /** Ticks from the start of the count-in. */
  at: number;
  ticks: number;
  /** Sounding pitch, or null when nothing new sounds here (a rest or a tied note). */
  midi: number | null;
  /** How long the sound lasts, ties included. */
  soundTicks: number;
}

export interface Click {
  at: number;
  accent: boolean;
  /** 1.. during the count-in, otherwise null. */
  countIn: number | null;
}

export interface Timeline {
  notes: TimedNote[];
  clicks: Click[];
  end: number;
}

export function timeline(piece: Piece, options: { fromBar?: number; countIn?: boolean } = {}): Timeline {
  const fromBar = Math.min(options.fromBar ?? 0, piece.bars.length - 1);
  const beat = beatTicks(piece);
  const full = meterTicks(piece);
  const shift = transpositionOf(piece.instrument);
  const clicks: Click[] = [];
  let at = 0;

  if (options.countIn) {
    // An upbeat comes in at the end of the bar, so the count runs up to it.
    const first = barTicks(piece.bars[fromBar]);
    const length = full + (fromBar === 0 && first < full ? full - first : 0);
    for (let t = 0, n = 1; t < length - 0.01; t += beat, n += 1) {
      clicks.push({ at: t, accent: t % full === 0, countIn: ((n - 1) % Math.round(full / beat)) + 1 });
    }
    at = length;
  }

  const notes: TimedNote[] = [];
  for (let b = fromBar; b < piece.bars.length; b += 1) {
    const length = barTicks(piece.bars[b]);
    const upbeat = b === 0 && length < full;
    for (let t = upbeat ? (length % beat) : 0; t < length - 0.01; t += beat) {
      clicks.push({ at: at + t, accent: !upbeat && t === 0, countIn: null });
    }
    piece.bars[b].forEach((item, i) => {
      const ticks = itemTicks(item);
      const midi = item.pitch ? writtenMidi(item.pitch) - shift : null;
      notes.push({ place: { bar: b, item: i }, at, ticks, midi, soundTicks: ticks });
      at += ticks;
    });
  }

  // A tied note is one sound: the first note lasts longer, the next one is silent.
  for (let i = notes.length - 2; i >= 0; i -= 1) {
    const { place, midi } = notes[i];
    if (piece.bars[place.bar][place.item].tie && midi !== null && notes[i + 1].midi === midi) {
      notes[i].soundTicks += notes[i + 1].soundTicks;
      notes[i + 1].midi = null;
    }
  }
  return { notes, clicks, end: at };
}

export interface PlayOptions {
  bpm: number;
  melody: boolean;
  metronome: boolean;
  countIn: boolean;
  fromBar?: number;
  onPlace: (place: Place | null, countIn: number | null) => void;
  onEnd: () => void;
}

const START_DELAY_SEC = 0.15;
const LOOKAHEAD_SEC = 0.15;
const TICK_MS = 25;

/** Starts at once; returns the stop function. `ctx` must be made and resumed in the tap. */
export function play(ctx: AudioContext, piece: Piece, options: PlayOptions): () => void {
  const { notes, clicks, end } = timeline(piece, options);
  const secPerTick = 60 / options.bpm / beatTicks(piece);
  const startAt = ctx.currentTime + START_DELAY_SEC;
  const output = createBackingOutput(ctx);
  let nextNote = 0;
  let nextClick = 0;
  let shownNote = 0;
  let shownClick = 0;

  const stop = () => {
    clearInterval(timer);
    output.master.gain.value = 0;
    output.master.disconnect();
  };
  const tick = () => {
    const horizon = (ctx.currentTime + LOOKAHEAD_SEC - startAt) / secPerTick;
    for (; nextNote < notes.length && notes[nextNote].at < horizon; nextNote += 1) {
      const { at, midi, soundTicks } = notes[nextNote];
      if (midi === null || !options.melody) continue;
      playEvent(ctx, output.input, { voice: 'lead', midi, offsetBeats: 0, durationBeats: soundTicks * 0.92, velocity: 0.5 }, startAt + at * secPerTick, secPerTick);
    }
    for (; nextClick < clicks.length && clicks[nextClick].at < horizon; nextClick += 1) {
      const { at, accent, countIn } = clicks[nextClick];
      if (countIn === null && !options.metronome) continue;
      playEvent(ctx, output.input, { voice: 'hat', midi: null, offsetBeats: 0, durationBeats: 1, velocity: accent ? 0.9 : 0.45 }, startAt + at * secPerTick, secPerTick);
    }

    const now = (ctx.currentTime - startAt) / secPerTick;
    for (; shownClick < clicks.length && clicks[shownClick].at <= now; shownClick += 1) {
      if (clicks[shownClick].countIn !== null) options.onPlace(null, clicks[shownClick].countIn);
    }
    let reached: TimedNote | null = null;
    for (; shownNote < notes.length && notes[shownNote].at <= now; shownNote += 1) reached = notes[shownNote];
    if (reached) options.onPlace(reached.place, null);
    if (now >= end) {
      stop();
      options.onEnd();
    }
  };
  const timer = setInterval(tick, TICK_MS);
  return stop;
}
