/**
 * The pieces Grajek can play a backing for. To add or replace a piece, edit
 * only this list: a piece is the chords of one tune by scale degree (1 = I,
 * 5 = V), bar by bar; the styles in `styles.ts` and the key controls work
 * with any piece of the same meter without further changes.
 */
import type { Piece } from './types.ts';

export const PIECES: readonly Piece[] = [
  {
    id: 'wlazl-kotek',
    title: 'Wlazł kotek na płotek',
    origin: 'melodia ludowa, domena publiczna',
    beatsPerBar: 4,
    // C | G7 C | C | G7 C: the strong-beat notes of the melody are chord tones.
    bars: [
      [{ degree: 1, quality: 'maj', beats: 4 }],
      [
        { degree: 5, quality: 'dom7', beats: 2 },
        { degree: 1, quality: 'maj', beats: 2 },
      ],
      [{ degree: 1, quality: 'maj', beats: 4 }],
      [
        { degree: 5, quality: 'dom7', beats: 2 },
        { degree: 1, quality: 'maj', beats: 2 },
      ],
    ],
  },
];

export const DEFAULT_PIECE: Piece = PIECES[0];
