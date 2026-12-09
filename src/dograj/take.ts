/**
 * The shape of a take, shared by everything in Dograj się.
 *
 * A take lies on one timeline: a base track starting at 0 s plus one layer, the
 * player's recording, with an alignment offset. In S-06 the base is the
 * backing rendered from its settings (`kind: 'backing'`); S-07 adds
 * `kind: 'track'` (a track recorded by someone else) to `TakeBase` without
 * touching the recorder, the mixer or the store.
 */
import { DEFAULT_PIECE, PIECES, type Piece } from '../graj/repertoire/index.ts';

export interface BackingBase {
  kind: 'backing';
  pieceId: string;
  styleId: string;
  bpm: number;
  /** Transposition in semitones, 0-11. */
  key: number;
}

/** A track recorded by someone else and loaded into Grajek (S-07). The title is copied so lists never need the track row. */
export interface TrackBase {
  kind: 'track';
  trackId: string;
  title: string;
}

/** The base track of a take. */
export type TakeBase = BackingBase | TrackBase;

export interface Take {
  id: string;
  /** ISO timestamp of the start of the recording. */
  createdAt: string;
  /** Local calendar date of the start, `YYYY-MM-DD`. */
  day: string;
  instrument: string;
  base: TakeBase;
  /** Length of the recorded layer, ms. */
  durationMs: number;
  /** Sample rate of the stored PCM. */
  sampleRate: number;
  /** Latency compensation of the layer, ms (see the recorder). */
  alignMs: number;
}

/** The backing is rendered in whole passes of the piece until it covers at least this long. */
export const MIN_BACKING_SECONDS = 90;

export function pieceOf(base: BackingBase): Piece {
  return PIECES.find((piece) => piece.id === base.pieceId) ?? DEFAULT_PIECE;
}

function beatsOfPiece(piece: Piece): number {
  return piece.bars.length * piece.beatsPerBar;
}

/** One bar of count-in, ms. */
export function countInMs(piece: Piece, bpm: number): number {
  return (piece.beatsPerBar * 60_000) / bpm;
}

/** One pass of the whole piece, ms. */
export function passMs(piece: Piece, bpm: number): number {
  return (beatsOfPiece(piece) * 60_000) / bpm;
}

/** How many whole passes cover `MIN_BACKING_SECONDS`. */
export function passesFor(piece: Piece, bpm: number): number {
  return Math.max(1, Math.ceil((MIN_BACKING_SECONDS * 1000) / passMs(piece, bpm)));
}

/** The length of the base: count-in bar plus whole passes, ms. */
export function baseLengthMs(base: BackingBase): number {
  const piece = pieceOf(base);
  return countInMs(piece, base.bpm) + passesFor(piece, base.bpm) * passMs(piece, base.bpm);
}
