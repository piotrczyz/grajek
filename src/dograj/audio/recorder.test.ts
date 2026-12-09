import { describe, expect, it } from 'vitest';
import {
  createFakeAudioContext,
  createFakeMic,
  createFakeWorkletNode,
  fakeBuffer,
  type FakeContextOptions,
} from './fakeAudio.ts';
import { alignMsOf, FALLBACK_ALIGN_MS, recordOver, START_DELAY_S } from './recorder.ts';

function setup(options: FakeContextOptions = {}, micLatency?: number) {
  const ctx = createFakeAudioContext(options);
  const mic = createFakeMic(micLatency);
  const node = createFakeWorkletNode();
  const timers: (() => void)[] = [];
  const recording = recordOver({
    ctx,
    mic,
    base: fakeBuffer(),
    deps: {
      createWorkletNode: () => node,
      after: (fn) => {
        timers.push(fn);
        return () => {
          const i = timers.indexOf(fn);
          if (i >= 0) timers.splice(i, 1);
        };
      },
    },
  });
  return { ctx, mic, node, timers, recording };
}

const ramp = (from: number, n: number) => Array.from({ length: n }, (_, i) => from + i);

describe('recordOver', () => {
  it('connects the capture before the base starts at t0 on the same clock', () => {
    const { ctx, mic, recording } = setup();
    ctx.time = 2;
    recording.start();
    expect(recording.t0).toBeCloseTo(2 + START_DELAY_S, 6);
    expect(mic.connections).toHaveLength(1);
    expect(ctx.sources).toHaveLength(1);
    expect(ctx.sources[0].startedAt).toBe(recording.t0);
    expect(ctx.sources[0].startedAt!).toBeGreaterThan(ctx.currentTime);
  });

  it('joins chunks and trims them so that sample 0 is base time 0', async () => {
    const { ctx, node, recording } = setup();
    recording.start(); // t0 = 0.15 s = frame 1200 at 8 kHz
    node.chunk(1000, ramp(1, 300)); // frames 1000..1299
    node.chunk(1300, ramp(1001, 100)); // frames 1300..1399
    recording.stop();
    node.done();
    const layer = await recording.finished;
    expect(layer.samples).toHaveLength(200);
    expect(layer.samples[0]).toBe(201); // frame 1200
    expect(layer.samples[99]).toBe(300);
    expect(layer.samples[100]).toBe(1001);
    expect(layer.durationMs).toBeCloseTo((200 / ctx.sampleRate) * 1000, 6);
  });

  it('pads the start with silence when the capture began after t0', async () => {
    const { node, recording } = setup();
    recording.start();
    node.chunk(1300, ramp(1, 50)); // 100 frames after t0
    recording.stop();
    node.done();
    const layer = await recording.finished;
    expect(layer.samples).toHaveLength(150);
    expect(Array.from(layer.samples.subarray(0, 100)).every((v) => v === 0)).toBe(true);
    expect(layer.samples[100]).toBe(1);
  });

  it('finishes exactly once when stop is called repeatedly and the base ends afterwards', async () => {
    const { ctx, node, recording } = setup();
    recording.start();
    node.chunk(1200, ramp(1, 10));
    recording.stop();
    recording.stop();
    ctx.sources[0].finish();
    expect(node.posted).toEqual([{ type: 'stop' }]);
    node.done();
    node.done();
    const layer = await recording.finished;
    expect(layer.samples).toHaveLength(10);
    expect(node.disconnected).toBe(1);
  });

  it('finishes when the base ends by itself', async () => {
    const { ctx, node, recording } = setup();
    recording.start();
    node.chunk(1200, ramp(1, 10));
    ctx.sources[0].finish();
    expect(node.posted).toEqual([{ type: 'stop' }]);
    node.done();
    expect((await recording.finished).samples).toHaveLength(10);
  });

  it('finishes by the flush timer when the worklet never answers', async () => {
    const { node, timers, recording } = setup();
    recording.start();
    node.chunk(1200, ramp(1, 10));
    recording.stop();
    expect(timers).toHaveLength(1);
    timers[0]();
    expect((await recording.finished).samples).toHaveLength(10);
  });
});

describe('alignMsOf', () => {
  const ctxOf = (o: FakeContextOptions) => createFakeAudioContext(o);

  it('prefers outputLatency over baseLatency', () => {
    expect(alignMsOf(ctxOf({ outputLatency: 0.05, baseLatency: 0.01 }), createFakeMic())).toBeCloseTo(50, 6);
  });

  it('uses baseLatency when outputLatency is missing or zero', () => {
    expect(alignMsOf(ctxOf({ baseLatency: 0.02 }), createFakeMic())).toBeCloseTo(20, 6);
    expect(alignMsOf(ctxOf({ outputLatency: 0, baseLatency: 0.02 }), createFakeMic())).toBeCloseTo(20, 6);
  });

  it('adds the mic input latency', () => {
    expect(alignMsOf(ctxOf({ outputLatency: 0.05 }), createFakeMic(0.03))).toBeCloseTo(80, 6);
  });

  it('uses the input latency alone when no output latency is reported', () => {
    expect(alignMsOf(ctxOf({}), createFakeMic(0.03))).toBeCloseTo(30, 6);
  });

  it('falls back to a fixed value when nothing is reported', () => {
    expect(alignMsOf(ctxOf({}), createFakeMic())).toBe(FALLBACK_ALIGN_MS);
  });
});
