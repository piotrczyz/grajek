interface WakeLockSentinelLike {
  release(): Promise<void>;
}

/**
 * Asks the browser to keep the screen on, best effort: the player reads the
 * snapshot from a music stand without touching the phone. Returns the release
 * function; both are no-ops when the browser has no wake lock or refuses it.
 */
export function keepScreenOn(): () => void {
  let released = false;
  let lock: WakeLockSentinelLike | null = null;

  try {
    const wakeLock = (navigator as Navigator & { wakeLock?: { request(type: 'screen'): Promise<WakeLockSentinelLike> } })
      .wakeLock;
    if (!wakeLock) return () => {};
    wakeLock.request('screen').then(
      (granted) => {
        if (released) void granted.release().catch(() => {});
        else lock = granted;
      },
      () => {},
    );
  } catch {
    return () => {};
  }

  return () => {
    released = true;
    void lock?.release().catch(() => {});
    lock = null;
  };
}
