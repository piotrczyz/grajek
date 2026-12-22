import { describe, expect, it, vi } from 'vitest';
import type { PlaySession, PlaySessionStore } from '../played-minutes/index.ts';
import { MicError } from '../spike-nuty/audio/mic.ts';
import { createFakeAudioContext, createFakeMic, fakeBuffer } from './audio/fakeAudio.ts';
import type { RecordedLayer, Recording } from './audio/recorder.ts';
import type { PreparedBase } from './base.ts';
import { startTake, type TakeDeps, type TakeState } from './session.ts';
import type { BackingBase, Take, TrackBase } from './take.ts';
import type { TakeStore } from './takeStore.ts';

const base: BackingBase = { kind: 'backing', pieceId: 'wlazl-kotek', styleId: 'pop', bpm: 120, key: 0 };
// At 120 BPM the count-in bar is 2000 ms.
const layerOf = (durationMs: number): RecordedLayer => ({
  samples: new Float32Array(Math.round(durationMs * 8)),
  durationMs,
  alignMs: 90,
});

const flush = async () => {
  for (let i = 0; i < 20; i += 1) await Promise.resolve();
};

function setup(over: Partial<TakeDeps> = {}, takeBase: TakeDeps['base'] = base) {
  const ctx = createFakeAudioContext();
  const mic = createFakeMic();
  const calls: string[] = [];
  let resolveFinished: (layer: RecordedLayer) => void = () => {};
  const recording: Recording & { stopCalls: number; startCalls: number } = {
    t0: 0.15,
    stopCalls: 0,
    startCalls: 0,
    start() {
      recording.startCalls += 1;
      calls.push('record.start');
    },
    stop() {
      recording.stopCalls += 1;
    },
    finished: new Promise<RecordedLayer>((resolve) => {
      resolveFinished = resolve;
    }),
  };
  const takeSaves: { take: Take; pcm: ArrayBuffer }[] = [];
  const takeStore: TakeStore = {
    save: vi.fn((take, pcm) => {
      takeSaves.push({ take, pcm });
      return Promise.resolve();
    }),
    list: () => Promise.resolve([]),
    loadAudio: () => Promise.resolve(null),
    remove: () => Promise.resolve(),
  };
  const playSaves: PlaySession[] = [];
  const playSessionStore: PlaySessionStore = {
    save: vi.fn((s: PlaySession) => {
      playSaves.push(s);
      return Promise.resolve(s);
    }),
    weekTotals: () => Promise.resolve({ thisWeekMs: 0, lastWeekMs: 0 }),
    previousSnapshotSession: () => Promise.resolve(null),
    weekSessions: () => Promise.resolve([]),
  };
  const tempoStarts: Parameters<TakeDeps['listenForTempo']>[0][] = [];
  const tempoStops: number[] = [];
  const listenForTempo: TakeDeps['listenForTempo'] = (args) => {
    tempoStarts.push(args);
    calls.push('tempo.start');
    return {
      setReference: () => {},
      stop: () => {
        // Order of the end path: the tempo listener goes before the microphone.
        tempoStops.push(mic.stopped);
        calls.push('tempo.stop');
      },
    };
  };
  let tick: () => void = () => {};
  let hidden: () => void = () => {};
  const deps: Partial<TakeDeps> = {
    createContext: vi.fn(() => {
      calls.push('createContext');
      return ctx as unknown as AudioContext;
    }),
    openMic: vi.fn(() => {
      calls.push('openMic');
      return Promise.resolve(mic as never);
    }),
    listenForTempo,
    loadWorklet: vi.fn(() => {
      calls.push('loadWorklet');
      return Promise.resolve();
    }),
    prepare: vi.fn(() => {
      calls.push('prepare');
      return Promise.resolve({ buffer: fakeBuffer(), countInMs: 2000 });
    }),
    record: vi.fn(() => recording),
    countPlayed: vi.fn(() => Promise.resolve(3000)),
    takeStore,
    playSessionStore,
    every: (fn) => {
      tick = fn;
      return () => {};
    },
    onPageHidden: (cb) => {
      hidden = cb;
      return () => {};
    },
    newId: (() => {
      let n = 0;
      return () => `id-${(n += 1)}`;
    })(),
    now: () => new Date(2026, 11, 8, 18, 0, 0),
    ...over,
  };
  const session = startTake({ instrument: 'Gitara', base: takeBase, ...deps });
  const phases: string[] = [];
  session.subscribe((s) => {
    if (phases.at(-1) !== s.phase) phases.push(s.phase);
  });
  return {
    ctx,
    mic,
    calls,
    session,
    recording,
    takeSaves,
    playSaves,
    takeStore,
    playSessionStore,
    phases,
    tempoStarts,
    tempoStops,
    finish: (layer: RecordedLayer) => resolveFinished(layer),
    tick: () => tick(),
    hide: () => hidden(),
  };
}

const lastState = (s: { session: { state(): TakeState } }) => s.session.state();

describe('startTake', () => {
  it('requests the context and the microphone before the first await', () => {
    const s = setup();
    expect(s.calls).toEqual(['createContext', 'openMic']);
  });

  it('goes preparing, count-in, recording, finishing, done in order', async () => {
    const s = setup();
    await flush();
    expect(s.calls).toContain('prepare');
    expect(s.calls).toContain('loadWorklet');
    expect(s.recording.startCalls).toBe(1);
    expect(lastState(s).phase).toBe('count-in');
    s.ctx.time = 0.15 + 3; // 1 s into the take after the 2 s count-in
    s.tick();
    expect(lastState(s).phase).toBe('recording');
    expect(lastState(s).elapsedMs).toBeCloseTo(1000, 3);
    s.session.stop();
    s.finish(layerOf(5000));
    await flush();
    expect(s.phases).toEqual(['preparing', 'count-in', 'recording', 'finishing', 'done']);
    expect(lastState(s).result).toBe('saved');
  });

  it('saves the take and the PlaySession with backing and instrument', async () => {
    const s = setup();
    await flush();
    s.session.stop();
    s.finish(layerOf(5000));
    await flush();
    expect(s.takeSaves).toHaveLength(1);
    expect(s.takeSaves[0].take).toMatchObject({
      instrument: 'Gitara',
      durationMs: 5000,
      alignMs: 90,
      sampleRate: 8000,
      day: '2026-12-08',
      base,
    });
    expect(s.playSaves).toEqual([
      expect.objectContaining({ playedMs: 3000, totalMs: 5000, withBacking: true, instrument: 'Gitara', day: '2026-12-08' }),
    ]);
    expect(lastState(s).take).toEqual(s.takeSaves[0].take);
    expect(lastState(s).pcm).toBe(s.takeSaves[0].pcm);
    expect(s.mic.stopped).toBe(1);
    expect(s.ctx.closed).toBe(true);
  });

  it('finalizes once however many ends arrive: Skończ, page hidden, unmount, then the base ending', async () => {
    const s = setup();
    await flush();
    s.session.stop();
    s.hide();
    s.session.stop();
    s.finish(layerOf(5000));
    await flush();
    expect(s.recording.stopCalls).toBe(1);
    expect(s.takeSaves).toHaveLength(1);
    expect(s.playSaves).toHaveLength(1);
    expect(s.mic.stopped).toBe(1);
  });

  it('finalizes once when the base ends by itself', async () => {
    const s = setup();
    await flush();
    s.finish(layerOf(5000));
    await flush();
    expect(s.takeSaves).toHaveLength(1);
    expect(lastState(s).phase).toBe('done');
  });

  it('ends on a hidden page', async () => {
    const s = setup();
    await flush();
    s.hide();
    expect(s.recording.stopCalls).toBe(1);
    s.finish(layerOf(5000));
    await flush();
    expect(lastState(s).result).toBe('saved');
  });

  it('skips the PlaySession when no minutes were counted', async () => {
    const s = setup({ countPlayed: vi.fn(() => Promise.resolve(0)) });
    await flush();
    s.finish(layerOf(5000));
    await flush();
    expect(s.playSaves).toHaveLength(0);
    expect(s.takeSaves).toHaveLength(1);
  });

  it('still saves the PlaySession when the take save fails, and keeps the take for listening', async () => {
    const s = setup();
    (s.takeStore.save as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('quota'));
    await flush();
    s.finish(layerOf(5000));
    await flush();
    expect(s.playSaves).toHaveLength(1);
    expect(lastState(s).result).toBe('save-failed');
    expect(lastState(s).take).not.toBeNull();
    expect(lastState(s).pcm).not.toBeNull();
  });

  it('discards a take shorter than the count-in: too-short, nothing stored', async () => {
    const s = setup();
    await flush();
    s.session.stop();
    s.finish(layerOf(1500));
    await flush();
    expect(lastState(s).result).toBe('too-short');
    expect(lastState(s).take).toBeNull();
    expect(s.takeSaves).toHaveLength(0);
    expect(s.playSaves).toHaveLength(0);
  });

  it('reports the reason and starts nothing when the microphone is denied', async () => {
    const s = setup({ openMic: vi.fn(() => Promise.reject(new MicError('denied'))) });
    await flush();
    expect(lastState(s).phase).toBe('mic-failed');
    expect(lastState(s).micError).toBe('denied');
    expect(s.recording.startCalls).toBe(0);
    expect(s.ctx.closed).toBe(true);
  });

  it('ends in prepare-failed, not mic-failed, when the base cannot be prepared', async () => {
    const s = setup({ prepare: vi.fn(() => Promise.reject(new Error('no suspend'))) });
    await flush();
    expect(lastState(s).phase).toBe('prepare-failed');
    expect(lastState(s).micError).toBeNull();
    expect(s.mic.stopped).toBe(1);
    expect(s.ctx.closed).toBe(true);
    expect(s.recording.startCalls).toBe(0);
  });

  it('ends in prepare-failed when the worklet cannot load', async () => {
    const s = setup({ loadWorklet: vi.fn(() => Promise.reject(new Error('no worklet'))) });
    await flush();
    expect(lastState(s).phase).toBe('prepare-failed');
  });

  it('goes to finishing at once on stop while preparing and frees the mic before the render', async () => {
    let micReady: (mic: never) => void = () => {};
    const prepare = vi.fn(() => Promise.resolve({ buffer: fakeBuffer(), countInMs: 2000 }));
    const s = setup({
      openMic: vi.fn(
        () =>
          new Promise<never>((resolve) => {
            micReady = resolve;
          }),
      ),
      prepare,
    });
    await flush();
    s.session.stop();
    expect(lastState(s).phase).toBe('finishing');
    micReady(s.mic as never);
    await flush();
    expect(prepare).not.toHaveBeenCalled();
    expect(s.mic.stopped).toBe(1);
    expect(s.ctx.closed).toBe(true);
    expect(lastState(s).phase).toBe('done');
    expect(lastState(s).result).toBeNull();
  });

  it('releases everything when ended while still preparing', async () => {
    let release: () => void = () => {};
    const s = setup({
      prepare: vi.fn(
        () =>
          new Promise<PreparedBase>((resolve) => {
            release = () => resolve({ buffer: fakeBuffer(), countInMs: 2000 });
          }),
      ),
    });
    await flush();
    s.session.stop();
    release();
    await flush();
    expect(s.recording.startCalls).toBe(0);
    expect(s.mic.stopped).toBe(1);
    expect(s.takeSaves).toHaveLength(0);
    expect(lastState(s).phase).toBe('done');
  });
});

describe('startTake over a track base', () => {
  const trackBase: TrackBase = { kind: 'track', trackId: 'k1', title: 'Sto lat' };

  it('runs the phases in order, prepares the track base and saves the take and the PlaySession with it', async () => {
    const prepare = vi.fn(() => Promise.resolve({ buffer: fakeBuffer(), countInMs: 2000 }));
    const trackStore = { loadAudio: vi.fn() };
    const s = setup({ prepare, trackStore }, trackBase);
    await flush();
    expect(prepare).toHaveBeenCalledWith(trackBase, expect.objectContaining({ trackStore }));
    expect(lastState(s).phase).toBe('count-in');
    s.ctx.time = 0.15 + 3;
    s.tick();
    expect(lastState(s).phase).toBe('recording');
    s.session.stop();
    s.finish(layerOf(5000));
    await flush();
    expect(s.phases).toEqual(['preparing', 'count-in', 'recording', 'finishing', 'done']);
    expect(s.takeSaves[0].take.base).toEqual(trackBase);
    expect(s.playSaves).toEqual([
      expect.objectContaining({ withBacking: true, instrument: 'Gitara', playedMs: 3000 }),
    ]);
  });

  it('uses the silent lead of the track as the count-in for the too-short rule', async () => {
    const s = setup({}, trackBase);
    await flush();
    s.session.stop();
    s.finish(layerOf(1500));
    await flush();
    expect(lastState(s).result).toBe('too-short');
    expect(s.takeSaves).toHaveLength(0);
  });

  it('ends in prepare-failed when the track cannot be loaded or decoded', async () => {
    const s = setup({ prepare: vi.fn(() => Promise.reject(new Error('decode'))) }, trackBase);
    await flush();
    expect(lastState(s).phase).toBe('prepare-failed');
    expect(s.mic.stopped).toBe(1);
    expect(s.ctx.closed).toBe(true);
  });
});

describe('startTake tempo listener', () => {
  const trackBase: TrackBase = { kind: 'track', trackId: 'k1', title: 'Sto lat' };

  it('starts with the set tempo as reference for a backing, once the take starts, in headphones', async () => {
    const s = setup({ headphones: true });
    await flush();
    expect(s.tempoStarts).toHaveLength(1);
    expect(s.tempoStarts[0]).toMatchObject({ referenceBpm: 120, source: s.mic.source });
    expect(s.calls.indexOf('tempo.start')).toBeGreaterThan(s.calls.indexOf('record.start'));
    expect(lastState(s).tempo).toEqual({ status: 'listening', bpm: null });
    s.tempoStarts[0].onTempo(97);
    expect(lastState(s).tempo).toEqual({ status: 'listening', bpm: 97 });
    s.tempoStarts[0].onTempo(null);
    expect(lastState(s).tempo).toEqual({ status: 'listening', bpm: null });
  });

  it('starts with no reference when the base is someone else\'s track', async () => {
    const s = setup({ headphones: true }, trackBase);
    await flush();
    expect(s.tempoStarts).toHaveLength(1);
    expect(s.tempoStarts[0].referenceBpm).toBeNull();
  });

  it('shows a failed listener as an error status and keeps recording', async () => {
    const s = setup({ headphones: true });
    await flush();
    s.tempoStarts[0].onFailed();
    expect(lastState(s).tempo).toEqual({ status: 'other', bpm: null });
    expect(lastState(s).phase).toBe('count-in');
    expect(s.recording.stopCalls).toBe(0);
  });

  it('never starts on the speaker', async () => {
    for (const over of [{}, { headphones: false }]) {
      const s = setup(over);
      await flush();
      s.session.stop();
      s.finish(layerOf(5000));
      await flush();
      expect(s.tempoStarts).toHaveLength(0);
      expect(lastState(s).tempo.bpm).toBeNull();
    }
  });

  it('stops before the microphone when the take is stopped', async () => {
    const s = setup({ headphones: true });
    await flush();
    s.session.stop();
    s.finish(layerOf(5000));
    await flush();
    expect(s.tempoStops).toEqual([0]);
    expect(s.mic.stopped).toBe(1);
  });

  it('stops before the microphone when the page is hidden', async () => {
    const s = setup({ headphones: true });
    await flush();
    s.hide();
    s.finish(layerOf(5000));
    await flush();
    expect(s.tempoStops).toEqual([0]);
    expect(s.mic.stopped).toBe(1);
  });

  it('stops before the microphone when the base ends the recording by itself', async () => {
    const s = setup({ headphones: true });
    await flush();
    s.finish(layerOf(5000));
    await flush();
    expect(s.tempoStops).toEqual([0]);
    expect(s.mic.stopped).toBe(1);
  });

  it('never starts when the microphone fails, and nothing is left running', async () => {
    const s = setup({ headphones: true, openMic: vi.fn(() => Promise.reject(new MicError('denied'))) });
    await flush();
    expect(lastState(s).phase).toBe('mic-failed');
    expect(s.tempoStarts).toHaveLength(0);
  });

  it('never starts when the base cannot be prepared', async () => {
    const s = setup({ headphones: true, prepare: vi.fn(() => Promise.reject(new Error('x'))) });
    await flush();
    expect(lastState(s).phase).toBe('prepare-failed');
    expect(s.tempoStarts).toHaveLength(0);
  });

  it('saves the same take and the same minutes with and without the listener', async () => {
    const run = async (headphones: boolean) => {
      const s = setup({ headphones });
      await flush();
      s.tempoStarts[0]?.onTempo(88);
      s.session.stop();
      s.finish(layerOf(5000));
      await flush();
      return {
        take: s.takeSaves[0].take,
        pcm: new Uint8Array(s.takeSaves[0].pcm),
        play: s.playSaves[0],
        playedMs: s.session.state().playedMs,
      };
    };
    const off = await run(false);
    const on = await run(true);
    expect(on.take).toEqual(off.take);
    expect(on.pcm).toEqual(off.pcm);
    expect(on.play).toEqual(off.play);
    expect(on.playedMs).toBe(off.playedMs);
  });
});
