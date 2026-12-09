/**
 * Records the microphone over a base track on one audio clock.
 *
 * An AudioWorklet (`public/recorder-worklet.js`) copies the mic PCM on the same
 * context that plays the base buffer, tagging each chunk with its context
 * frame. The base starts at `t0`; the capture starts before it, and the layer
 * is cut or padded so that its sample 0 is base time 0. The base is any
 * `AudioBuffer`: the seam S-07 uses to drop in a track recorded by someone else.
 */

/** The worklet module, a plain precached asset. */
export const RECORDER_WORKLET_URL = `${import.meta.env.BASE_URL}recorder-worklet.js`;

/** Base starts this long after `start()`, so the capture is running before it. */
export const START_DELAY_S = 0.15;
/** Used when the browser reports neither an output nor an input latency, ms. */
export const FALLBACK_ALIGN_MS = 120;
/** How long `stop()` waits for the worklet's last chunk before finishing anyway, ms. */
export const FLUSH_TIMEOUT_MS = 250;

export type RecorderContext = Pick<
  AudioContext,
  'currentTime' | 'sampleRate' | 'destination' | 'createBufferSource' | 'createGain'
> & { baseLatency?: number; outputLatency?: number };

export interface WorkletNodeLike {
  port: { onmessage: ((event: { data: unknown }) => void) | null; postMessage(message: unknown): void };
  connect(destination: AudioNode): unknown;
  disconnect(): void;
}

export interface RecorderMic {
  source: Pick<MediaStreamAudioSourceNode, 'connect' | 'disconnect'> & { mediaStream?: MediaStream };
}

export interface RecorderDeps {
  createWorkletNode: (ctx: RecorderContext) => WorkletNodeLike;
  /** Runs `fn` once after `ms`; returns the cancel function. */
  after: (fn: () => void, ms: number) => () => void;
}

export interface RecordedLayer {
  /** Mono samples; sample 0 is base time 0 (before `alignMs`). */
  samples: Float32Array;
  durationMs: number;
  alignMs: number;
}

export interface Recording {
  /** Context time at which base time 0 plays. */
  readonly t0: number;
  /** Starts the capture and schedules the base. Call once. */
  start(): void;
  /** Idempotent. Ends the capture and the base. */
  stop(): void;
  /** Resolves once, whichever of `stop()` and the base ending comes first. */
  finished: Promise<RecordedLayer>;
}

export const defaultRecorderDeps: RecorderDeps = {
  createWorkletNode: (ctx) =>
    new AudioWorkletNode(ctx as unknown as BaseAudioContext, 'grajek-recorder', {
      numberOfInputs: 1,
      numberOfOutputs: 1,
      channelCount: 1,
    }) as unknown as WorkletNodeLike,
  after(fn, ms) {
    const id = setTimeout(fn, ms);
    return () => clearTimeout(id);
  },
};

/** Loads the worklet module. Await it after the tap, before `recordOver`. */
export function loadRecorderWorklet(ctx: AudioContext, url = RECORDER_WORKLET_URL): Promise<void> {
  return ctx.audioWorklet.addModule(url);
}

function positive(value: number | undefined | null): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

function inputLatencyS(mic: RecorderMic): number | null {
  try {
    const track = mic.source.mediaStream?.getAudioTracks()[0];
    return positive((track?.getSettings() as { latency?: number } | undefined)?.latency);
  } catch {
    return null;
  }
}

/** Output latency (`outputLatency`, else `baseLatency`) plus the mic's input latency; a fixed fallback when neither is reported. */
export function alignMsOf(ctx: RecorderContext, mic: RecorderMic): number {
  const output = positive(ctx.outputLatency) ?? positive(ctx.baseLatency);
  const input = inputLatencyS(mic);
  if (output === null && input === null) return FALLBACK_ALIGN_MS;
  return ((output ?? 0) + (input ?? 0)) * 1000;
}

interface Chunk {
  startFrame: number;
  samples: Float32Array;
}

export function recordOver(args: {
  ctx: RecorderContext;
  mic: RecorderMic;
  base: AudioBuffer;
  deps?: Partial<RecorderDeps>;
}): Recording {
  const { ctx, mic, base } = args;
  const d: RecorderDeps = { ...defaultRecorderDeps, ...args.deps };
  const chunks: Chunk[] = [];
  let t0 = 0;
  let started = false;
  let finishing = false;
  let finishedOnce = false;
  let node: WorkletNodeLike | null = null;
  let baseSource: AudioBufferSourceNode | null = null;
  let cancelFlushTimer: (() => void) | null = null;
  let resolveFinished: (layer: RecordedLayer) => void = () => {};
  const finished = new Promise<RecordedLayer>((resolve) => {
    resolveFinished = resolve;
  });

  function build(): RecordedLayer {
    const sampleRate = ctx.sampleRate;
    const t0Frame = Math.round(t0 * sampleRate);
    let end = 0;
    for (const chunk of chunks) end = Math.max(end, chunk.startFrame + chunk.samples.length - t0Frame);
    const samples = new Float32Array(Math.max(0, end));
    for (const chunk of chunks) {
      const at = chunk.startFrame - t0Frame;
      if (at >= 0) samples.set(chunk.samples, at);
      else if (-at < chunk.samples.length) samples.set(chunk.samples.subarray(-at), 0);
    }
    return { samples, durationMs: (samples.length / sampleRate) * 1000, alignMs: alignMsOf(ctx, mic) };
  }

  function finish(): void {
    if (finishedOnce) return;
    finishedOnce = true;
    cancelFlushTimer?.();
    cancelFlushTimer = null;
    try {
      mic.source.disconnect(node as unknown as AudioNode);
    } catch {
      // Already disconnected.
    }
    try {
      node?.disconnect();
    } catch {
      // Already disconnected.
    }
    if (node) node.port.onmessage = null;
    resolveFinished(build());
  }

  function stop(): void {
    if (!started || finishing) return;
    finishing = true;
    try {
      baseSource?.stop();
    } catch {
      // Already stopped.
    }
    if (!node) return finish();
    node.port.postMessage({ type: 'stop' });
    cancelFlushTimer = d.after(finish, FLUSH_TIMEOUT_MS);
  }

  return {
    get t0() {
      return t0;
    },
    finished,
    start() {
      if (started) return;
      started = true;
      t0 = ctx.currentTime + START_DELAY_S;

      node = d.createWorkletNode(ctx);
      node.port.onmessage = (event) => {
        const data = event.data as { startFrame?: number; samples?: Float32Array; done?: boolean };
        if (data.samples && typeof data.startFrame === 'number') {
          chunks.push({ startFrame: data.startFrame, samples: data.samples });
        }
        if (data.done && finishing) finish();
      };
      // Zero gain into the destination so Safari keeps pulling the worklet.
      const silent = ctx.createGain();
      silent.gain.value = 0;
      silent.connect(ctx.destination);
      mic.source.connect(node as unknown as AudioNode);
      node.connect(silent);

      baseSource = ctx.createBufferSource();
      baseSource.buffer = base;
      baseSource.connect(ctx.destination);
      baseSource.onended = () => {
        if (!finishing) stop();
      };
      baseSource.start(t0);
    },
    stop,
  };
}
