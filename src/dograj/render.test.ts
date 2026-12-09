import { describe, expect, it } from 'vitest';
import { createFakeBackingContext } from '../graj/audio/fakeContext.ts';
import { createSequencer, progressionSteps } from '../graj/music/sequencer.ts';
import { PIECES } from '../graj/repertoire/index.ts';
import { renderBacking, type OfflineLike } from './render.ts';
import { baseLengthMs, passesFor, type BackingBase } from './take.ts';

const base: BackingBase = { kind: 'backing', pieceId: PIECES[0].id, styleId: 'pop', bpm: 120, key: 2 };

function setup() {
  const fake = createFakeBackingContext();
  const requested: { length: number; sampleRate: number }[] = [];
  const suspends: { at: number; resolve: () => void }[] = [];
  const startedBeforeRender: number[] = [];
  const buffer = { length: 1 } as unknown as AudioBuffer;
  const createOfflineContext = (length: number, sampleRate: number): OfflineLike => {
    requested.push({ length, sampleRate });
    return Object.assign(fake.ctx, {
      suspend: (at: number) => new Promise<void>((resolve) => suspends.push({ at, resolve })),
      resume: () => Promise.resolve(),
      // Simulates the render: every suspension fires in time order and lets the renderer add notes.
      async startRendering() {
        startedBeforeRender.push(fake.started.length);
        for (const s of [...suspends].sort((a, b) => a.at - b.at)) {
          s.resolve();
          for (let i = 0; i < 5; i += 1) await Promise.resolve();
        }
        return buffer;
      },
    }) as OfflineLike;
  };
  return { fake, requested, buffer, createOfflineContext, startedBeforeRender };
}

describe('renderBacking', () => {
  it('sizes the offline context to the whole base at the requested sample rate', async () => {
    const { requested, createOfflineContext } = setup();
    await renderBacking(base, { sampleRate: 44100, createOfflineContext });
    expect(requested).toEqual([{ length: Math.ceil((baseLengthMs(base) / 1000) * 44100), sampleRate: 44100 }]);
  });

  it('adds the notes chunk by chunk while rendering instead of all at once', async () => {
    const { fake, createOfflineContext, startedBeforeRender } = setup();
    await renderBacking(base, { sampleRate: 48000, createOfflineContext });
    // Only the count-in and the first seconds are in the graph when the render starts.
    expect(startedBeforeRender[0]).toBeLessThan(fake.started.length / 5);
  });

  it('returns the rendered buffer and the count-in length', async () => {
    const { buffer, createOfflineContext } = setup();
    const result = await renderBacking(base, { sampleRate: 48000, createOfflineContext });
    expect(result.buffer).toBe(buffer);
    expect(result.countInMs).toBe(2000);
  });

  it('puts one click per beat of the count-in bar first, then the sequencer steps after it', async () => {
    const { fake, createOfflineContext } = setup();
    await renderBacking(base, { sampleRate: 48000, createOfflineContext });

    const clicks = fake.started.filter((n) => n.kind === 'noise' && n.at < 2);
    expect(clicks.map((c) => c.at)).toEqual([0, 0.5, 1, 1.5]);

    // The expected sound count: every event of every step, drawn from the same sequencer.
    const sequencer = createSequencer({ styleId: 'pop', bpm: 120, key: 2 }, PIECES[0]);
    const steps = passesFor(PIECES[0], 120) * progressionSteps(PIECES[0]);
    let events = 0;
    for (let i = 0; i < steps; i += 1) events += sequencer.next().events.length;
    expect(fake.started.length).toBe(4 + events);

    // Nothing but the count-in sounds before 2 s; the first step starts exactly at 2 s.
    const afterCountIn = fake.started.filter((n) => n.at >= 2);
    expect(afterCountIn.length).toBe(events);
    expect(Math.min(...afterCountIn.map((n) => n.at))).toBe(2);
    expect(Math.max(...fake.started.map((n) => n.at))).toBeLessThan(baseLengthMs(base) / 1000);
  });
});
