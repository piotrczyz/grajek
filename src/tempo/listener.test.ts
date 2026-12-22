import { describe, expect, it, vi } from 'vitest';
import type { WorkletNodeLike } from '../dograj/audio/recorder.ts';
import { listenForTempo } from './listener.ts';

function fakeNode() {
  const posted: unknown[] = [];
  const node = {
    port: {
      onmessage: null as ((event: { data: unknown }) => void) | null,
      postMessage: (message: unknown) => void posted.push(message),
    },
    connect: vi.fn(),
    disconnect: vi.fn(),
    posted,
  };
  return node satisfies WorkletNodeLike & { posted: unknown[] };
}

function setup(options: { load?: () => Promise<void> } = {}) {
  const silent = { gain: { value: 1 }, connect: vi.fn(), disconnect: vi.fn() };
  const ctx = { sampleRate: 22_050, destination: {}, createGain: () => silent } as unknown as AudioContext;
  const source = { connect: vi.fn(), disconnect: vi.fn() };
  const node = fakeNode();
  const createNode = vi.fn(() => node);
  const onTempo = vi.fn();
  const onFailed = vi.fn();
  const listening = listenForTempo({
    ctx,
    source,
    referenceBpm: 100,
    onTempo,
    onFailed,
    loadWorklet: options.load ?? (() => Promise.resolve()),
    createNode,
  });
  return { ctx, source, node, silent, createNode, onTempo, onFailed, listening };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
/** A chunk the tracker accepts; far too short for a reading. */
const chunk = () => ({ samples: new Float32Array(128) });

describe('listenForTempo', () => {
  it('taps the source through a silent node once the worklet is loaded', async () => {
    const { source, node, silent, createNode } = setup();
    await flush();
    expect(createNode).toHaveBeenCalledTimes(1);
    expect(source.connect).toHaveBeenCalledWith(node);
    expect(node.connect).toHaveBeenCalledWith(silent);
    expect(silent.gain.value).toBe(0);
  });

  it('stops cleanly: tells the worklet, disconnects only its own nodes, stays quiet afterwards', async () => {
    const { source, node, silent, onTempo, onFailed, listening } = setup();
    await flush();
    const deliver = node.port.onmessage;
    listening.stop();
    expect(node.posted).toEqual([{ type: 'stop' }]);
    expect(source.disconnect).toHaveBeenCalledWith(node);
    expect(source.disconnect).toHaveBeenCalledTimes(1);
    expect(node.disconnect).toHaveBeenCalledTimes(1);
    expect(silent.disconnect).toHaveBeenCalledTimes(1);
    expect(node.port.onmessage).toBeNull();
    deliver?.({ data: chunk() });
    expect(onTempo).not.toHaveBeenCalled();
    expect(onFailed).not.toHaveBeenCalled();
  });

  it('stop is idempotent', async () => {
    const { node, source, listening } = setup();
    await flush();
    listening.stop();
    listening.stop();
    expect(node.posted).toHaveLength(1);
    expect(source.disconnect).toHaveBeenCalledTimes(1);
    expect(node.disconnect).toHaveBeenCalledTimes(1);
  });

  it('creates no node when stopped before the worklet finished loading', async () => {
    let finish: () => void = () => {};
    const { createNode, source, onFailed, listening } = setup({ load: () => new Promise<void>((r) => (finish = r)) });
    listening.stop();
    finish();
    await flush();
    expect(createNode).not.toHaveBeenCalled();
    expect(source.connect).not.toHaveBeenCalled();
    expect(onFailed).not.toHaveBeenCalled();
  });

  it('survives a source that was already disconnected with the microphone', async () => {
    const { source, node, listening } = setup();
    await flush();
    source.disconnect.mockImplementation(() => {
      throw new Error('not connected');
    });
    expect(() => listening.stop()).not.toThrow();
    expect(node.disconnect).toHaveBeenCalledTimes(1);
  });

  it('calls the failure handler once when the worklet cannot be loaded', async () => {
    const { onFailed, createNode } = setup({ load: () => Promise.reject(new Error('no worklet')) });
    await flush();
    expect(onFailed).toHaveBeenCalledTimes(1);
    expect(createNode).not.toHaveBeenCalled();
  });

  it('does not call the failure handler when stopped before the load failed', async () => {
    let fail: (e: Error) => void = () => {};
    const { onFailed, listening } = setup({ load: () => new Promise<void>((_, reject) => (fail = reject)) });
    listening.stop();
    fail(new Error('late'));
    await flush();
    expect(onFailed).not.toHaveBeenCalled();
  });

  it('passes a reading from the tracker on to the screen', async () => {
    const { node, onTempo } = setup();
    await flush();
    // Ten seconds of silence: the tracker answers "not sure" from about 5 s on.
    for (let i = 0; i < (10 * 22_050) / 128; i += 1) node.port.onmessage?.({ data: chunk() });
    expect(onTempo).toHaveBeenCalledWith(null);
  });
});
