// A minimal AudioContext stand-in for tests (jsdom has no Web Audio). Records
// what is started and how the parameters are driven.
import type { BackingContext } from './voices.ts';

export interface StartedNode {
  kind: 'osc' | 'noise';
  at: number;
  hz: number;
}

export interface FakeParam {
  value: number;
  /** How many times `.value = ...` was assigned. */
  valueSets: number;
  calls: { method: string; args: number[] }[];
  setValueAtTime(value: number, at: number): void;
  linearRampToValueAtTime(value: number, at: number): void;
  exponentialRampToValueAtTime(value: number, at: number): void;
  cancelScheduledValues(at: number): void;
}

function param(initial = 0): FakeParam {
  let value = initial;
  const p: FakeParam = {
    get value() {
      return value;
    },
    set value(next: number) {
      value = next;
      p.valueSets += 1;
    },
    valueSets: 0,
    calls: [],
    setValueAtTime: (...args) => void p.calls.push({ method: 'setValueAtTime', args }),
    linearRampToValueAtTime: (...args) => void p.calls.push({ method: 'linearRampToValueAtTime', args }),
    exponentialRampToValueAtTime: (...args) => void p.calls.push({ method: 'exponentialRampToValueAtTime', args }),
    cancelScheduledValues: (...args) => void p.calls.push({ method: 'cancelScheduledValues', args }),
  };
  return p;
}

function node(extra: Record<string, unknown> = {}) {
  return { connect: () => {}, disconnect: () => {}, ...extra };
}

export interface FakeBackingContext {
  ctx: BackingContext;
  started: StartedNode[];
  /** The first gain created is the master gain. */
  gains: { gain: FakeParam }[];
  advance(seconds: number): void;
  setTime(seconds: number): void;
}

export function createFakeBackingContext(): FakeBackingContext {
  let time = 0;
  const started: StartedNode[] = [];
  const gains: { gain: FakeParam }[] = [];

  const ctx = {
    get currentTime() {
      return time;
    },
    sampleRate: 8000,
    destination: node(),
    createGain() {
      const gain = param(1);
      const g = node({ gain });
      gains.push({ gain });
      return g;
    },
    createOscillator() {
      const frequency = param(440);
      return node({
        type: 'sine',
        frequency,
        detune: param(),
        onended: null,
        start(at: number) {
          started.push({ kind: 'osc', at, hz: frequency.value });
        },
        stop: () => {},
      });
    },
    createBiquadFilter: () => node({ type: 'lowpass', frequency: param(350), Q: param(1) }),
    createDynamicsCompressor: () =>
      node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }),
    createBuffer: (_channels: number, length: number) => ({ getChannelData: () => new Float32Array(length) }),
    createBufferSource: () =>
      node({
        buffer: null,
        onended: null,
        start(at: number) {
          started.push({ kind: 'noise', at, hz: 0 });
        },
        stop: () => {},
      }),
  } as unknown as BackingContext;

  return {
    ctx,
    started,
    gains,
    advance: (seconds) => {
      time += seconds;
    },
    setTime: (seconds) => {
      time = seconds;
    },
  };
}
