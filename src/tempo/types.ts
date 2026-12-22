import type { MicErrorKind } from '../spike-nuty/audio/mic.ts';

/**
 * Where the backing sounds. The microphone hears a speaker, and then the tempo
 * of the backing drowns out the player's, so tempo is read only in headphones
 * or with the backing off.
 */
export type BackingOutput = 'speaker' | 'headphones' | 'off';

export type TempoStatus = 'opening' | 'listening' | MicErrorKind;

export interface LiveTempo {
  status: TempoStatus;
  /** The tempo played now; `null` while it is not clear. */
  bpm: number | null;
}

export const NO_TEMPO: LiveTempo = { status: 'opening', bpm: null };
