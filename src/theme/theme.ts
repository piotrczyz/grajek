// Light/dark theme: resolve, apply, persist and observe. The inline script in
// index.html applies the same rule before first paint, so keep them in step.

export type Theme = 'light' | 'dark';

/** localStorage key of the visitor's pick; absent means "follow the system". */
export const THEME_KEY = 'grajek.theme';

/** Browser chrome colour per theme (the single <meta name="theme-color">). */
export const THEME_COLORS: Record<Theme, string> = { light: '#ECEBF3', dark: '#16141F' };

const DARK_QUERY = '(prefers-color-scheme: dark)';

const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((listener) => listener());
}

/** The stored pick, or null when nothing (or something invalid) is stored. */
export function readStoredTheme(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

function darkQuery(): MediaQueryList | null {
  try {
    return typeof matchMedia === 'function' ? matchMedia(DARK_QUERY) : null;
  } catch {
    return null;
  }
}

export function systemTheme(): Theme {
  return darkQuery()?.matches ? 'dark' : 'light';
}

/** Stored pick if there is one, otherwise the system setting. */
export function resolveTheme(): Theme {
  return readStoredTheme() ?? systemTheme();
}

/** Writes the theme to <html> (data-theme, color-scheme) and the theme-color meta. */
export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme]);
}

/** Stores the visitor's pick, applies it and tells subscribers. */
export function setTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage blocked: the pick only lasts for this session.
  }
  applyTheme(theme);
  notify();
}

export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Applies the effective theme and keeps following the system setting while the
 * visitor has not picked one. Returns a function that detaches the listener.
 */
export function initTheme(): () => void {
  applyTheme(resolveTheme());
  const query = darkQuery();
  if (!query || typeof query.addEventListener !== 'function') return () => {};
  const onChange = () => {
    if (readStoredTheme() !== null) return;
    applyTheme(systemTheme());
    notify();
  };
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}
