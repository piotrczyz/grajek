import { useSyncExternalStore } from 'react';
import { resolveTheme, setTheme, subscribeTheme, type Theme } from './theme.ts';

export function useTheme(): { theme: Theme; toggle: () => void } {
  const theme = useSyncExternalStore(subscribeTheme, resolveTheme);
  return { theme, toggle: () => setTheme(theme === 'dark' ? 'light' : 'dark') };
}
