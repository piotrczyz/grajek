// The lazy entry of the own pieces: VexFlow stays out of the main entry chunk.
import { lazy } from 'react';

export const LazyPiecesScreen = lazy(() => import('./PiecesScreen.tsx'));
