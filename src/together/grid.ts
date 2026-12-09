/**
 * The shared bar grid. The backing is a pure function of the room settings and
 * the step, so the only thing phones must share is the wall clock: the bar grid
 * is anchored to Unix time (bar `n` starts at `n * barMs`), and each phone starts
 * on the next bar line. Pure: no `Date.now()` here, the clock is injected.
 */
import { stepsPerBar } from '../graj/music/sequencer.ts';
import type { Piece } from '../graj/repertoire/index.ts';
import type { RoomSettings } from './roomCode.ts';

export interface Clock {
  now(): number;
}

export const systemClock: Clock = { now: () => Date.now() };

/** The first bar line is at least this far after the tap (ms). */
export const MIN_LEAD_MS = 300;

export interface GridPosition {
  barIndex: number;
  barInPiece: number;
  /** The first step of that bar inside the piece loop. */
  step: number;
}

export interface BarLine extends GridPosition {
  /** Epoch ms of the bar line. */
  epochMs: number;
}

/** Length of one bar in milliseconds (not rounded: 85 BPM is not an integer). */
export function barMs(settings: Pick<RoomSettings, 'bpm'>, piece: Piece): number {
  return (piece.beatsPerBar * 60000) / settings.bpm;
}

function positionOfBar(barIndex: number, piece: Piece): GridPosition {
  const total = piece.bars.length;
  const barInPiece = ((barIndex % total) + total) % total;
  return { barIndex, barInPiece, step: barInPiece * stepsPerBar(piece) };
}

/** The bar that contains `epochMs`. */
export function positionAt(epochMs: number, settings: Pick<RoomSettings, 'bpm'>, piece: Piece): GridPosition {
  return positionOfBar(Math.floor(epochMs / barMs(settings, piece)), piece);
}

/** The first bar line at least `minLeadMs` after `nowMs`. */
export function nextBarLine(
  nowMs: number,
  settings: Pick<RoomSettings, 'bpm'>,
  piece: Piece,
  minLeadMs: number = MIN_LEAD_MS,
): BarLine {
  const length = barMs(settings, piece);
  const barIndex = Math.ceil((nowMs + minLeadMs) / length);
  const epochMs = barIndex * length;
  return { ...positionOfBar(barIndex, piece), epochMs };
}

/** Maps a wall-clock target to an audio-context time; read the clock when the context runs. */
export function audioTimeFor(currentTime: number, nowMs: number, targetEpochMs: number): number {
  return currentTime + (targetEpochMs - nowMs) / 1000;
}
