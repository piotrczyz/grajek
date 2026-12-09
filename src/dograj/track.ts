/**
 * A recording loaded from outside (a friend's or a teacher's track, S-07) and
 * the limits that keep it usable on a phone. All limits live here.
 */
export interface Track {
  id: string;
  title: string;
  /** ISO timestamp of the import. */
  importedAt: string;
  /** Length of the decoded audio, ms. */
  durationMs: number;
  mimeType: string;
}

/** Largest file taken in, bytes. Checked before decoding. */
export const MAX_TRACK_BYTES = 50 * 1024 * 1024;
/** Longest track, ms (a long decoded buffer is large in memory). */
export const MAX_TRACK_MS = 5 * 60_000;
/** Shortest track, ms. */
export const MIN_TRACK_MS = 2_000;
/** Silence before a track, ms: its count-in, so the player gets a moment to get ready. */
export const TRACK_LEAD_MS = 2_000;
/** Sample rate of the exported file. */
export const EXPORT_SAMPLE_RATE = 22_050;

const TITLE_MAX = 60;
const TITLE_FALLBACK = 'Nagranie';

/** The file name without its extension, trimmed and capped; a fallback when nothing is left. */
export function trackTitle(fileName: string | undefined): string {
  const withoutExtension = (fileName ?? '').replace(/\.[^./\\]{1,8}$/, '');
  const title = withoutExtension.trim().slice(0, TITLE_MAX).trim();
  return title || TITLE_FALLBACK;
}
