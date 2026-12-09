import { afterEach, describe, expect, it, vi } from 'vitest';
import { keepScreenOn } from './keepScreenOn.ts';

function setWakeLock(value: unknown) {
  Object.defineProperty(navigator, 'wakeLock', { value, configurable: true });
}

afterEach(() => {
  Reflect.deleteProperty(navigator, 'wakeLock');
});

describe('keepScreenOn', () => {
  it('requests the screen wake lock and releases it on demand', async () => {
    const release = vi.fn(() => Promise.resolve());
    const request = vi.fn(() => Promise.resolve({ release }));
    setWakeLock({ request });
    const off = keepScreenOn();
    expect(request).toHaveBeenCalledWith('screen');
    await Promise.resolve();
    off();
    expect(release).toHaveBeenCalledTimes(1);
  });

  it('releases a lock that is granted after the release was asked for', async () => {
    const release = vi.fn(() => Promise.resolve());
    let grant: (lock: { release: typeof release }) => void = () => {};
    setWakeLock({ request: () => new Promise((resolve) => (grant = resolve)) });
    const off = keepScreenOn();
    off();
    grant({ release });
    await Promise.resolve();
    expect(release).toHaveBeenCalledTimes(1);
  });

  it('is a no-op without wake lock support', () => {
    expect(() => keepScreenOn()()).not.toThrow();
  });

  it('survives a refused or throwing request', async () => {
    setWakeLock({ request: () => Promise.reject(new Error('refused')) });
    const off = keepScreenOn();
    await Promise.resolve();
    expect(() => off()).not.toThrow();
    setWakeLock({
      request: () => {
        throw new Error('sync');
      },
    });
    expect(() => keepScreenOn()()).not.toThrow();
  });
});
