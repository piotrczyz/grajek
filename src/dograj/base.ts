/**
 * The one seam between a take and its base track. Recording, listening and
 * export all rebuild the same timeline through `prepareBase`:
 *
 * - backing: rendered offline from its settings, a count-in bar first;
 * - track: the stored file decoded, with `TRACK_LEAD_MS` of silence in front
 *   that serves as its count-in.
 */
import { renderBacking, type RenderedBacking } from './render.ts';
import { countInMs, pieceOf, type BackingBase, type TakeBase } from './take.ts';
import { TRACK_LEAD_MS } from './track.ts';
import { createIndexedDbTrackStore, type TrackStore } from './trackStore.ts';

/** What `prepareBase` needs from an audio context (a real or an offline one). */
export type BaseContext = Pick<BaseAudioContext, 'decodeAudioData' | 'createBuffer'>;

export interface PrepareDeps {
  ctx: BaseContext;
  sampleRate: number;
  /** Default to the IndexedDB store, created on first use. */
  trackStore?: Pick<TrackStore, 'loadAudio'>;
  render?: (base: BackingBase, deps: { sampleRate: number }) => Promise<RenderedBacking>;
}

export type PreparedBase = RenderedBacking;

export type PrepareBase = (base: TakeBase, deps: PrepareDeps) => Promise<PreparedBase>;

/** The count-in of a base, ms: the backing's count-in bar, or the silent lead of a track. */
export function countInMsOf(base: TakeBase): number {
  return base.kind === 'backing' ? countInMs(pieceOf(base), base.bpm) : TRACK_LEAD_MS;
}

export const prepareBase: PrepareBase = async (base, deps) => {
  if (base.kind === 'backing') {
    return (deps.render ?? renderBacking)(base, { sampleRate: deps.sampleRate });
  }

  const store = deps.trackStore ?? createIndexedDbTrackStore();
  const bytes = await store.loadAudio(base.trackId);
  if (!bytes) throw new Error('missing track');
  // decodeAudioData may detach its input.
  const decoded = await deps.ctx.decodeAudioData(bytes.slice(0));

  const leadFrames = Math.round((TRACK_LEAD_MS / 1000) * decoded.sampleRate);
  const buffer = deps.ctx.createBuffer(decoded.numberOfChannels, leadFrames + decoded.length, decoded.sampleRate);
  for (let channel = 0; channel < decoded.numberOfChannels; channel += 1) {
    buffer.getChannelData(channel).set(decoded.getChannelData(channel), leadFrames);
  }
  return { buffer, countInMs: TRACK_LEAD_MS };
};
