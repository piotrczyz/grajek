/**
 * The whole of a take as one mono file, for handing over: the base from 0 s and
 * the player's layer `alignMs` earlier (its latency compensation), the same
 * offsets and gains as `playMix`, rendered offline at `EXPORT_SAMPLE_RATE`.
 *
 * A track base starts after its silent lead, so chained hand-overs do not pile
 * up silence; a backing keeps its count-in bar, a cue for the next player.
 */
import { prepareBase, type BaseContext, type PrepareBase } from './base.ts';
import { layerBuffer, type MixerContext } from './audio/mixer.ts';
import { decodePcm } from './pcm.ts';
import type { Take } from './take.ts';
import { EXPORT_SAMPLE_RATE, TRACK_LEAD_MS } from './track.ts';
import type { TrackStore } from './trackStore.ts';

export type MixdownContext = BaseContext &
  MixerContext & {
    startRendering(): Promise<AudioBuffer>;
  };

export interface MixdownDeps {
  createOfflineContext: (length: number, sampleRate: number) => MixdownContext;
  prepare: PrepareBase;
  trackStore?: Pick<TrackStore, 'loadAudio'>;
}

export interface Mixdown {
  samples: Float32Array;
  sampleRate: number;
}

const defaultDeps: MixdownDeps = {
  createOfflineContext: (length, sampleRate) =>
    new OfflineAudioContext(1, length, sampleRate) as unknown as MixdownContext,
  prepare: prepareBase,
};

export async function mixdownTake(
  take: Take,
  pcm: ArrayBuffer,
  given: Partial<MixdownDeps> = {},
): Promise<Mixdown> {
  const deps = { ...defaultDeps, ...given };
  const rate = EXPORT_SAMPLE_RATE;

  // The base is prepared on its own context: the render context needs its length.
  const base = await deps.prepare(take.base, {
    ctx: deps.createOfflineContext(1, rate),
    sampleRate: rate,
    trackStore: deps.trackStore,
  });
  const layerSeconds = take.durationMs / 1000;
  const alignSeconds = take.alignMs / 1000;
  const totalSeconds = Math.max(base.buffer.length / base.buffer.sampleRate, layerSeconds - alignSeconds);

  const ctx = deps.createOfflineContext(Math.max(1, Math.ceil(totalSeconds * rate)), rate);
  const baseSource = ctx.createBufferSource();
  baseSource.buffer = base.buffer;
  baseSource.connect(ctx.destination);
  baseSource.start(0);

  const layerSource = ctx.createBufferSource();
  layerSource.buffer = layerBuffer(ctx, decodePcm(pcm), take.sampleRate);
  layerSource.connect(ctx.destination);
  // The layer starts `alignMs` before the base: clipped to start 0, it plays from that offset.
  layerSource.start(0, alignSeconds);

  const rendered = await ctx.startRendering();
  const all = rendered.getChannelData(0);
  const skip = take.base.kind === 'track' ? Math.round((TRACK_LEAD_MS / 1000) * rate) : 0;
  return { samples: all.slice(Math.min(skip, all.length)), sampleRate: rate };
}

const FALLBACK_SLUG = 'nagranie';

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** `grajek-<YYYY-MM-DD>-<instrument, else the track title>.wav` */
export function exportFileName(take: Take): string {
  const label = slug(take.instrument) || (take.base.kind === 'track' ? slug(take.base.title) : '') || FALLBACK_SLUG;
  return `grajek-${take.day}-${label}.wav`;
}
