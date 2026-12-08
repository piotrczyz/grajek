/**
 * Listens to the whole: the base track and the layers on one clock. The base
 * starts at `t0`; each layer starts `alignMs` earlier (its latency
 * compensation), never before the clock itself.
 */

export type MixerContext = Pick<
  AudioContext,
  'currentTime' | 'sampleRate' | 'destination' | 'createBufferSource' | 'createGain' | 'createBuffer'
>;

export interface MixLayer {
  buffer: AudioBuffer;
  alignMs: number;
  gain: number;
}

export interface Mix {
  /** Idempotent. */
  stop(): void;
  /** Resolves when the longest source has ended (or the mix was stopped). */
  ended: Promise<void>;
}

/** Playback starts this long after the call, so the compensation of a layer can still start early. */
export const MIX_START_DELAY_S = 0.3;

/** A mono `AudioBuffer` of recorded samples, at the rate they were recorded. */
export function layerBuffer(ctx: MixerContext, samples: Float32Array, sampleRate: number): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.max(1, samples.length), sampleRate);
  buffer.getChannelData(0).set(samples);
  return buffer;
}

export function playMix(ctx: MixerContext, base: AudioBuffer, layers: readonly MixLayer[]): Mix {
  const t0 = ctx.currentTime + MIX_START_DELAY_S;
  const sources: AudioBufferSourceNode[] = [];
  let pending = 0;
  let stopped = false;
  let resolveEnded: () => void = () => {};
  const ended = new Promise<void>((resolve) => {
    resolveEnded = resolve;
  });

  const sourceEnded = () => {
    pending -= 1;
    if (pending <= 0) resolveEnded();
  };

  const add = (buffer: AudioBuffer, startAt: number, gain: number | null) => {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    if (gain === null) {
      source.connect(ctx.destination);
    } else {
      const node = ctx.createGain();
      node.gain.value = gain;
      source.connect(node);
      node.connect(ctx.destination);
    }
    source.onended = sourceEnded;
    pending += 1;
    sources.push(source);
    // A start in the past plays from the matching offset instead of being clipped.
    const now = ctx.currentTime;
    if (startAt >= now) source.start(startAt);
    else source.start(now, now - startAt);
  };

  add(base, t0, null);
  for (const layer of layers) add(layer.buffer, t0 - layer.alignMs / 1000, layer.gain);

  return {
    ended,
    stop() {
      if (stopped) return;
      stopped = true;
      for (const source of sources) {
        try {
          source.stop();
        } catch {
          // Never started or already stopped.
        }
      }
      resolveEnded();
    },
  };
}
