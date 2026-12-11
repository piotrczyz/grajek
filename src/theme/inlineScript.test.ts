import html from '../../index.html?raw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveTheme, THEME_COLORS, THEME_KEY } from './theme.ts';

const script = /<script>([\s\S]*?)<\/script>/.exec(html)?.[1] ?? '';

function runInlineScript() {
  new Function(script)();
  return {
    theme: document.documentElement.dataset.theme,
    scheme: document.documentElement.style.colorScheme,
    color: document.querySelector('meta[name="theme-color"]')?.getAttribute('content'),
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

describe('index.html inline theme script', () => {
  it('is a classic inline script that comes before the module entry and uses the shared key', () => {
    expect(script).toContain(THEME_KEY);
    expect(html.indexOf('<script>')).toBeLessThan(html.indexOf('type="module"'));
    expect(html.match(/<meta name="theme-color"/g)).toHaveLength(1);
  });

  const cases: { name: string; stored: string | null; dark: boolean | undefined }[] = [
    { name: 'stored light beats a dark system', stored: 'light', dark: true },
    { name: 'stored dark beats a light system', stored: 'dark', dark: false },
    { name: 'nothing stored follows a dark system', stored: null, dark: true },
    { name: 'nothing stored follows a light system', stored: null, dark: false },
    { name: 'an invalid stored value is ignored', stored: 'sepia', dark: true },
    { name: 'no matchMedia falls back to light', stored: null, dark: undefined },
  ];

  it.each(cases)('gives the same result as resolveTheme(): $name', ({ stored, dark }) => {
    if (stored !== null) localStorage.setItem(THEME_KEY, stored);
    vi.stubGlobal('matchMedia', dark === undefined ? undefined : () => ({ matches: dark }));
    const expected = resolveTheme();
    const result = runInlineScript();
    expect(result.theme).toBe(expected);
    expect(result.scheme).toBe(expected);
    expect(result.color).toBe(THEME_COLORS[expected]);
  });

  it('does not throw when localStorage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    expect(runInlineScript().theme).toBe(resolveTheme());
  });
});
