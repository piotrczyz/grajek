import { TO_DARK, TO_LIGHT } from './copy.ts';
import { useTheme } from './useTheme.ts';

/** Shows the icon of the theme a press switches to: a moon in light, a sun in dark. */
function ThemeIcon({ theme }: { theme: 'light' | 'dark' }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {theme === 'light' ? (
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
      ) : (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4" />
        </>
      )}
    </svg>
  );
}

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button type="button" className="poster-theme-toggle" aria-label={theme === 'dark' ? TO_LIGHT : TO_DARK} onClick={toggle}>
      <ThemeIcon theme={theme === 'dark' ? 'dark' : 'light'} />
    </button>
  );
}
