import type { Route } from './route.ts';

export interface Entry {
  id: string;
  label: string;
  hint: string;
  /** Where the entry leads; `null` while the feature is not built (shown disabled, "wkrótce"). */
  route: Route | null;
}

/** The entries of the start screen. A later slice turns one on by giving it a route. */
export const ENTRIES: readonly Entry[] = [
  { id: 'graj', label: 'Graj', hint: 'Podkład do grania', route: 'graj' },
  { id: 'dograj', label: 'Dograj się', hint: 'Dogrywka do nagrania', route: null },
  { id: 'razem', label: 'Razem', hint: 'Gra razem w jednym pokoju', route: 'razem' },
  { id: 'tetris', label: 'Tetris', hint: 'Układaj klocki', route: 'tetris' },
];
