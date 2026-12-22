/**
 * Browser glue of the live tempo: taps an open microphone with the recorder
 * worklet of Dograj się and feeds the samples to the tracker. It opens and
 * closes neither the microphone nor the context (the session owns both), and
 * keeps no audio.
 */
import { defaultRecorderDeps, loadRecorderWorklet, type WorkletNodeLike } from '../dograj/audio/recorder.ts';
import { createTempoTracker } from './tracker.ts';

export interface TempoListening {
  setReference(bpm: number | null): void;
  /** Idempotent. No reading arrives after it. */
  stop(): void;
}

export interface TempoListenerArgs {
  ctx: AudioContext;
  source: Pick<AudioNode, 'connect' | 'disconnect'>;
  /** The tempo set on the screen; `null` when it is not known. */
  referenceBpm: number | null;
  /** The tempo played, or `null` while it is not clear. */
  onTempo: (bpm: number | null) => void;
  /** The browser could not run the listener. */
  onFailed: () => void;
  loadWorklet?: (ctx: AudioContext) => Promise<void>;
  createNode?: (ctx: AudioContext) => WorkletNodeLike;
}

export function listenForTempo(args: TempoListenerArgs): TempoListening {
  const { ctx, source, onTempo, onFailed } = args;
  const load = args.loadWorklet ?? loadRecorderWorklet;
  const createNode = args.createNode ?? defaultRecorderDeps.createWorkletNode;
  const tracker = createTempoTracker(ctx.sampleRate, args.referenceBpm);
  let node: WorkletNodeLike | null = null;
  let silent: GainNode | null = null;
  let stopped = false;

  const begin = async () => {
    await load(ctx);
    if (stopped) return;
    node = createNode(ctx);
    node.port.onmessage = (event) => {
      const { samples } = event.data as { samples?: Float32Array };
      if (stopped || !samples) return;
      const reading = tracker.push(samples);
      if (reading !== undefined) onTempo(reading);
    };
    // Zero gain into the destination so Safari keeps pulling the worklet.
    silent = ctx.createGain();
    silent.gain.value = 0;
    silent.connect(ctx.destination);
    node.connect(silent);
    source.connect(node as unknown as AudioNode);
  };
  begin().catch(() => {
    if (!stopped) onFailed();
  });

  return {
    setReference: (bpm) => tracker.setReference(bpm),
    stop() {
      if (stopped) return;
      stopped = true;
      if (!node) return;
      node.port.onmessage = null;
      node.port.postMessage({ type: 'stop' });
      try {
        source.disconnect(node as unknown as AudioNode);
      } catch {
        // Already disconnected with the microphone.
      }
      node.disconnect();
      silent?.disconnect();
    },
  };
}
