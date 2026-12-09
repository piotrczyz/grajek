/**
 * Pure sequencer: turns (piece, style, key) into the note events of each grid
 * step, and holds the small state machine that decides which style, key and
 * tempo apply to the next step. No audio and no clock: the Web Audio engine
 * converts beats to seconds.
 */
import { DEFAULT_PIECE, STEPS_PER_BEAT, findStyle } from '../repertoire/index.ts';
import type { ChordQuality, Piece, Style } from '../repertoire/index.ts';
import { phraseForBar } from '../answer/phrase.ts';
import { bassNote, chordName, clampKey, clampTempo, voiceChord } from './theory.ts';

export type Voice = 'pad' | 'bass' | 'comp' | 'kick' | 'hat' | 'lead';

export interface NoteEvent {
  voice: Voice;
  /** MIDI note; `null` for the drum voices (the voice is the drum kind). */
  midi: number | null;
  /** Start offset from the beginning of the step, in beats. */
  offsetBeats: number;
  durationBeats: number;
  /** 0-1. The velocities of one chord hit add up to the hit's velocity. */
  velocity: number;
}

export interface SequenceConfig {
  piece: Piece;
  style: Style;
  /** Transposition in semitones, 0-11. */
  key: number;
}

export interface ChordInfo {
  degree: number;
  quality: ChordQuality;
  name: string;
  /** The sounding key (0-11 semitones above C) the chord was built with. */
  key: number;
}

export function stepsPerBar(piece: Piece): number {
  return piece.beatsPerBar * STEPS_PER_BEAT;
}

/** Steps of the whole progression before it loops. */
export function progressionSteps(piece: Piece): number {
  return piece.bars.length * stepsPerBar(piece);
}

interface Located {
  barIndex: number;
  stepInBar: number;
  /** Chord span sounding at this step and the step (in the bar) where it starts. */
  chord: { degree: number; quality: ChordQuality };
  spanStartStep: number;
  spanBeats: number;
}

function locate(piece: Piece, step: number): Located {
  const total = progressionSteps(piece);
  const looped = ((step % total) + total) % total;
  const perBar = stepsPerBar(piece);
  const barIndex = Math.floor(looped / perBar);
  const stepInBar = looped % perBar;
  let start = 0;
  for (const span of piece.bars[barIndex]) {
    const end = start + span.beats * STEPS_PER_BEAT;
    if (stepInBar < end) {
      return { barIndex, stepInBar, chord: span, spanStartStep: start, spanBeats: span.beats };
    }
    start = end;
  }
  const last = piece.bars[barIndex][piece.bars[barIndex].length - 1];
  return { barIndex, stepInBar, chord: last, spanStartStep: start, spanBeats: last.beats };
}

export function chordAt(config: SequenceConfig, step: number): ChordInfo {
  const { chord } = locate(config.piece, step);
  return {
    degree: chord.degree,
    quality: chord.quality,
    name: chordName(chord.degree, chord.quality, config.key),
    key: config.key,
  };
}

/** The next different chord in this progression, using the current key. */
export function nextChordName(config: SequenceConfig, step: number, current: ChordInfo): string | undefined {
  const end = step + progressionSteps(config.piece);
  let position = step;
  while (position < end) {
    const { stepInBar, spanStartStep, spanBeats } = locate(config.piece, position);
    position += spanStartStep + spanBeats * STEPS_PER_BEAT - stepInBar;
    const chord = chordAt(config, position);
    if (chord.name !== current.name) return chord.name;
  }
}

/** Note events that start at this step (absolute step index; the progression loops). */
export function stepEvents(config: SequenceConfig, step: number): NoteEvent[] {
  const { piece, style, key } = config;
  const at = locate(piece, step);
  const events: NoteEvent[] = [];
  const { degree, quality } = at.chord;

  if (at.stepInBar === at.spanStartStep) {
    const notes = voiceChord(degree, quality, key);
    for (const midi of notes) {
      events.push({
        voice: 'pad',
        midi,
        offsetBeats: 0,
        durationBeats: at.spanBeats,
        velocity: style.pad.velocity / notes.length,
      });
    }
  }

  const bassHit = style.bass[at.stepInBar];
  if (bassHit) {
    events.push({
      voice: 'bass',
      midi: bassNote(degree, key, bassHit.tone),
      offsetBeats: 0,
      durationBeats: bassHit.beats,
      velocity: bassHit.velocity,
    });
  }

  const compHit = style.comp[at.stepInBar];
  if (compHit) {
    const notes = voiceChord(degree, quality, key);
    for (const midi of notes) {
      events.push({
        voice: 'comp',
        midi,
        offsetBeats: 0,
        durationBeats: compHit.beats,
        velocity: compHit.velocity / notes.length,
      });
    }
  }

  const kickHit = style.kick[at.stepInBar];
  if (kickHit) {
    events.push({ voice: 'kick', midi: null, offsetBeats: 0, durationBeats: kickHit.beats, velocity: kickHit.velocity });
  }
  const hatHit = style.hat[at.stepInBar];
  if (hatHit) {
    events.push({ voice: 'hat', midi: null, offsetBeats: 0, durationBeats: hatHit.beats, velocity: hatHit.velocity });
  }
  return events;
}

/** Sum of the velocities of the events: the loudness proxy of the backing level test. */
export function loudnessProxy(events: readonly NoteEvent[]): number {
  return events.reduce((sum, event) => sum + event.velocity, 0);
}

/** Events that are sounding at the start of this step, including ones started on earlier steps. */
export function soundingAt(config: SequenceConfig, step: number): NoteEvent[] {
  const sounding: NoteEvent[] = [];
  const lookback = stepsPerBar(config.piece) * 2;
  for (let back = 0; back <= lookback; back += 1) {
    const from = step - back;
    if (from < 0) break;
    for (const event of stepEvents(config, from)) {
      const startBeat = back === 0 ? event.offsetBeats : -back / STEPS_PER_BEAT + event.offsetBeats;
      if (startBeat <= 0 && startBeat + event.durationBeats > 0) sounding.push(event);
    }
  }
  return sounding;
}

export interface Settings {
  styleId: string;
  bpm: number;
  key: number;
}

export interface StepResult {
  /** Absolute step index, counted from 0. */
  step: number;
  events: NoteEvent[];
  chord: ChordInfo;
  /** First step of a bar: style and key changes were adopted here. */
  barStart: boolean;
  settings: Settings;
  stepBeats: number;
  /** Answer game: who is on turn in this bar; null when the game is off. */
  turn: 'call' | 'answer' | null;
}

export interface Sequencer {
  /** The events of the next step. */
  next(): StepResult;
  /** Applies from the next bar line. */
  setStyle(styleId: string): void;
  /** Applies from the next step. */
  setTempo(bpm: number): void;
  /** Applies from the next bar line. */
  setKey(key: number): void;
  /** Applies from the next bar line. */
  setGame(on: boolean): void;
  /** What will apply once the pending changes are adopted. */
  pending(): Settings;
  /** Continues from this step (callers pass bar lines, so `barStart` stays right). */
  seek(step: number): void;
}

export function createSequencer(
  initial: Settings,
  piece: Piece = DEFAULT_PIECE,
  random: () => number = Math.random,
  startStep = 0,
): Sequencer {
  let active: Settings = { styleId: findStyle(initial.styleId).id, bpm: clampTempo(initial.bpm), key: clampKey(initial.key) };
  let wanted: Settings = { ...active };
  let step = startStep;
  let wantGame = false;
  let turn: 'call' | 'answer' | null = null;
  let phrase: Map<number, NoteEvent[]> | null = null;
  let lastPhrase: Map<number, NoteEvent[]> | null = null;

  return {
    next() {
      const barStart = step % stepsPerBar(piece) === 0;
      active = {
        styleId: barStart ? wanted.styleId : active.styleId,
        key: barStart ? wanted.key : active.key,
        bpm: wanted.bpm,
      };
      const config: SequenceConfig = { piece, style: findStyle(active.styleId), key: active.key };
      const stepInBar = step % stepsPerBar(piece);
      if (barStart) {
        if (!wantGame) {
          turn = null;
          phrase = null;
        } else if (turn === 'call') {
          turn = 'answer';
          phrase = null;
        } else {
          turn = 'call';
          phrase = phraseForBar(config, step, random, lastPhrase);
          lastPhrase = phrase;
        }
      }
      const events = stepEvents(config, step);
      if (phrase) events.push(...(phrase.get(stepInBar) ?? []));
      const result: StepResult = {
        step,
        events,
        turn,
        chord: chordAt(config, step),
        barStart,
        settings: { ...active },
        stepBeats: 1 / STEPS_PER_BEAT,
      };
      step += 1;
      return result;
    },
    setStyle(styleId) {
      wanted = { ...wanted, styleId: findStyle(styleId).id };
    },
    setTempo(bpm) {
      wanted = { ...wanted, bpm: clampTempo(bpm) };
    },
    setKey(key) {
      wanted = { ...wanted, key: clampKey(key) };
    },
    setGame(on) {
      wantGame = on;
    },
    pending: () => ({ ...wanted }),
    seek(to) {
      step = to;
    },
  };
}
