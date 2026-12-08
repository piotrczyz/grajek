/**
 * Plays a whole take: the base (the backing re-rendered from the take's settings, or the loaded track), and
 * the player's layer together. The context is created and resumed
 * synchronously (call it inside the "Odsłuchaj" tap); loading the audio and
 * rendering happen after.
 */
import { layerBuffer, playMix, type Mix } from './audio/mixer.ts';
import { decodePcm } from './pcm.ts';
import { prepareBase, type PrepareBase } from './base.ts';
import type { Take } from './take.ts';
import type { TrackStore } from './trackStore.ts';

export interface Playback {
  /** Idempotent; also cancels a playback that has not started yet. */
  stop(): void;
  /** Resolves when playback ended or was stopped; rejects when it could not start. */
  ended: Promise<void>;
}

export interface PlayDeps {
  prepare?: PrepareBase;
  trackStore?: Pick<TrackStore, 'loadAudio'>;
}

export type PlayTake = (take: Take, loadPcm: () => Promise<ArrayBuffer | null>, deps?: PlayDeps) => Playback;

export const playTake: PlayTake = (take, loadPcm, deps = {}) => {
  const ctx = new AudioContext();
  void Promise.resolve(ctx.resume()).catch(() => {});
  let stopped = false;
  let mix: Mix | null = null;

  const ended = (async () => {
    try {
      const [rendered, pcm] = await Promise.all([
        (deps.prepare ?? prepareBase)(take.base, { ctx, sampleRate: ctx.sampleRate, trackStore: deps.trackStore }),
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
