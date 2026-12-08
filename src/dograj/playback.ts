/**
 * Plays a whole take: the backing, re-rendered from the take's settings, and
 * the player's layer together. The context is created and resumed
 * synchronously (call it inside the "Odsłuchaj" tap); loading the audio and
 * rendering happen after.
 */
import { layerBuffer, playMix, type Mix } from './audio/mixer.ts';
import { decodePcm } from './pcm.ts';
import { renderBacking } from './render.ts';
import type { Take } from './take.ts';

export interface Playback {
  /** Idempotent; also cancels a playback that has not started yet. */
  stop(): void;
  /** Resolves when playback ended or was stopped; rejects when it could not start. */
  ended: Promise<void>;
}

export type PlayTake = (take: Take, loadPcm: () => Promise<ArrayBuffer | null>) => Playback;

export const playTake: PlayTake = (take, loadPcm) => {
  const ctx = new AudioContext();
  void Promise.resolve(ctx.resume()).catch(() => {});
  let stopped = false;
  let mix: Mix | null = null;

  const ended = (async () => {
    try {
      // Track bases are played from phase 2 on (prepareBase); until then they cannot be rebuilt here.
      if (take.base.kind !== 'backing') throw new Error('unsupported base');
      const [rendered, pcm] = await Promise.all([
        renderBacking(take.base, { sampleRate: ctx.sampleRate }),
        loadPcm(),
      ]);
      if (!pcm) throw new Error('missing audio');
      if (stopped) return;
      const layer = layerBuffer(ctx, decodePcm(pcm), take.sampleRate);
      mix = playMix(ctx, rendered.buffer, [{ buffer: layer, alignMs: take.alignMs, gain: 1 }]);
      await mix.ended;
    } finally {
      void ctx.close().catch(() => {});
    }
  })();

  return {
    ended,
    stop() {
      stopped = true;
      mix?.stop();
    },
  };
};
