// Test-only stand-ins for the Web Audio pieces Dograj się uses (jsdom has none),
// in the style of `src/graj/audio/fakeContext.ts`.
import type { MixerContext } from './mixer.ts';
import type { RecorderContext, RecorderMic, WorkletNodeLike } from './recorder.ts';

export interface FakeSource {
  buffer: unknown;
  startedAt: number | null;
  startOffset: number;
  stopped: number;
  onended: (() => void) | null;
  /** Test control: the source reaches its end. */
  finish(): void;
}

export interface FakeAudioContext extends RecorderContext, MixerContext {
  time: number;
  sources: FakeSource[];
  /** Everything connected to the destination directly or through a gain, for assertions. */
  gains: { gain: { value: number } }[];
  addedModules: string[];
  audioWorklet: { addModule(url: string): Promise<void> };
  resume(): Promise<void>;
  close(): Promise<void>;
  closed: boolean;
}

export interface FakeContextOptions {
  sampleRate?: number;
  baseLatency?: number;
  outputLatency?: number;
}

function node<T extends object>(extra: T) {
  return { connect: () => extra, disconnect: () => {}, ...extra };
}

export function createFakeAudioContext(options: FakeContextOptions = {}): FakeAudioContext {
  const sources: FakeSource[] = [];
  const gains: { gain: { value: number } }[] = [];
  const addedModules: string[] = [];
  const ctx = {
    time: 0,
    get currentTime() {
      return ctx.time;
    },
    sampleRate: options.sampleRate ?? 8000,
    baseLatency: options.baseLatency,
    outputLatency: options.outputLatency,
    destination: node({}),
    sources,
    gains,
    addedModules,
    closed: false,
    audioWorklet: {
      addModule(url: string) {
        addedModules.push(url);
        return Promise.resolve();
      },
    },
    resume: () => Promise.resolve(),
    close() {
      ctx.closed = true;
      return Promise.resolve();
    },
    createGain() {
      const g = node({ gain: { value: 1 } });
      gains.push(g);
      return g;
    },
    createBuffer(_channels: number, length: number, sampleRate: number) {
      const data = new Float32Array(length);
      return { length, sampleRate, getChannelData: () => data };
    },
    createBufferSource() {
      const source: FakeSource & ReturnType<typeof node> = {
        ...node({}),
        buffer: null,
        startedAt: null,
        startOffset: 0,
        stopped: 0,
        onended: null,
        start(at: number, offset = 0) {
          source.startedAt = at;
          source.startOffset = offset;
        },
        stop() {
          source.stopped += 1;
          if (source.stopped === 1) queueMicrotask(() => source.onended?.());
        },
        finish() {
          source.onended?.();
        },
      } as unknown as FakeSource & ReturnType<typeof node>;
      sources.push(source);
      return source;
    },
  };
  return ctx as unknown as FakeAudioContext;
}

export interface FakeWorkletNode extends WorkletNodeLike {
  posted: unknown[];
  /** Test control: the processor posts a chunk. */
  chunk(startFrame: number, samples: number[]): void;
  /** Test control: the processor reports the flush is done. */
  done(): void;
  disconnected: number;
}

export function createFakeWorkletNode(): FakeWorkletNode {
  const fake: FakeWorkletNode = {
    posted: [],
    disconnected: 0,
    port: {
      onmessage: null,
      postMessage: (message) => void fake.posted.push(message),
    },
    connect: () => undefined,
    disconnect: () => {
      fake.disconnected += 1;
    },
    chunk: (startFrame, samples) =>
      fake.port.onmessage?.({ data: { startFrame, samples: Float32Array.from(samples) } }),
    done: () => fake.port.onmessage?.({ data: { done: true } }),
  };
  return fake;
}

export interface FakeMic extends RecorderMic {
  connections: unknown[];
  stopped: number;
  stop(): void;
}

export function createFakeMic(latency?: number): FakeMic {
  const mic: FakeMic = {
    connections: [],
    stopped: 0,
    source: {
      connect: (destination: unknown) => {
        mic.connections.push(destination);
        return destination;
      },
      disconnect: () => {},
      mediaStream:
        latency === undefined
          ? undefined
          : ({ getAudioTracks: () => [{ getSettings: () => ({ latency }) }] } as unknown as MediaStream),
    } as unknown as RecorderMic['source'],
    stop() {
      mic.stopped += 1;
    },
  };
  return mic;
}

/** A fake base or layer buffer. */
export function fakeBuffer(length = 100, sampleRate = 8000): AudioBuffer {
  return { length, sampleRate, duration: length / sampleRate } as unknown as AudioBuffer;
}
