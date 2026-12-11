import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyTheme,
  initTheme,
  readStoredTheme,
  resolveTheme,
  setTheme,
  subscribeTheme,
  THEME_COLORS,
  THEME_KEY,
} from './theme.ts';

type Listener = () => void;

/** Stubs matchMedia; the returned `set` flips the system setting and fires listeners. */
function stubSystem(dark: boolean) {
  let matches = dark;
  const listeners = new Set<Listener>();
  vi.stubGlobal('matchMedia', () => ({
    get matches() {
      return matches;
    },
    addEventListener: (_: string, listener: Listener) => listeners.add(listener),
    removeEventListener: (_: string, listener: Listener) => listeners.delete(listener),
  }));
  return {
    set(next: boolean) {
      matches = next;
      listeners.forEach((listener) => listener());
    },
    listenerCount: () => listeners.size,
  };
}

beforeEach(() => {
  localStorage.clear();
  document.head.innerHTML = '<meta name="theme-color" content="#ECEBF3" />';
  delete document.documentElement.dataset.theme;
  document.documentElement.style.colorScheme = '';
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const meta = () => document.querySelector('meta[name="theme-color"]')?.getAttribute('content');

describe('resolveTheme', () => {
  it('lets the stored value win over the system setting', () => {
    stubSystem(true);
    localStorage.setItem(THEME_KEY, 'light');
    expect(resolveTheme()).toBe('light');
  });

  it('ignores an invalid stored value and follows the system', () => {
    stubSystem(true);
    localStorage.setItem(THEME_KEY, 'sepia');
    expect(readStoredTheme()).toBeNull();
    expect(resolveTheme()).toBe('dark');
  });

  it('follows the system when nothing is stored', () => {
    stubSystem(false);
    expect(resolveTheme()).toBe('light');
    stubSystem(true);
    expect(resolveTheme()).toBe('dark');
  });

  it('does not throw without matchMedia and falls back to light', () => {
    vi.stubGlobal('matchMedia', undefined);
    expect(resolveTheme()).toBe('light');
  });

  it('does not throw when localStorage is blocked', () => {
    stubSystem(true);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    expect(resolveTheme()).toBe('dark');
    expect(() => setTheme('light')).not.toThrow();
    expect(document.documentElement.dataset.theme).toBe('light');
  });
});

describe('applyTheme and setTheme', () => {
  it('writes data-theme, color-scheme and the theme-color meta', () => {
    applyTheme('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');
    expect(meta()).toBe(THEME_COLORS.dark);
    applyTheme('light');
    expect(meta()).toBe(THEME_COLORS.light);
  });

  it('persists the pick, applies it and notifies subscribers', () => {
    stubSystem(false);
    const listener = vi.fn();
    const unsubscribe = subscribeTheme(listener);
    setTheme('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(meta()).toBe('#16141F');
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    setTheme('light');
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('initTheme', () => {
  it('applies the system theme and reacts to a system change while nothing is stored', () => {
    const system = stubSystem(false);
    const listener = vi.fn();
    subscribeTheme(listener);
    const detach = initTheme();
    expect(document.documentElement.dataset.theme).toBe('light');
    system.set(true);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(meta()).toBe(THEME_COLORS.dark);
    expect(listener).toHaveBeenCalled();
    detach();
    expect(system.listenerCount()).toBe(0);
  });

  it('applies a stored pick and ignores later system changes', () => {
    const system = stubSystem(true);
    localStorage.setItem(THEME_KEY, 'light');
    initTheme();
    expect(document.documentElement.dataset.theme).toBe('light');
    system.set(false);
    system.set(true);
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('stops following the system once a pick is made', () => {
    const system = stubSystem(false);
    initTheme();
    setTheme('light');
    system.set(true);
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('does not throw without matchMedia', () => {
    vi.stubGlobal('matchMedia', undefined);
    expect(() => initTheme()()).not.toThrow();
    expect(document.documentElement.dataset.theme).toBe('light');
  });
});
