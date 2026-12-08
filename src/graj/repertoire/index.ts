export { DEFAULT_PIECE, PIECES } from './pieces.ts';
export { DEFAULT_STYLE_ID, STYLES } from './styles.ts';
export { STEPS_PER_BEAT } from './types.ts';
export type { BassHit, BassTone, ChordQuality, ChordSpan, Hit, Pattern, Piece, Style } from './types.ts';

import { STYLES } from './styles.ts';
import type { Style } from './types.ts';

/** The style with this id; the first one when the id is unknown. */
export function findStyle(id: string): Style {
  return STYLES.find((style) => style.id === id) ?? STYLES[0];
}
