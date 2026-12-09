import { useEffect, useReducer } from 'react';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  cellsOf,
  dropIntervalMs,
  hardDrop,
  moveLeft,
  moveRight,
  newGame,
  previewCells,
  rotate,
  softDrop,
  tick,
  togglePause,
  type GameState,
  type Kind,
} from './game.ts';
import {
  BACK,
  BOARD_LABEL,
  GAME_OVER,
  HARD_DROP,
  LEFT,
  LINES_LABEL,
  NEW_GAME,
  NEXT_LABEL,
  NEXT_PIECE_LABEL,
  PAUSE,
  RESUME,
  RIGHT,
  ROTATE,
  SOFT_DROP,
  TITLE,
} from './copy.ts';

type Action = 'left' | 'right' | 'rotate' | 'soft' | 'hard' | 'tick' | 'toggle' | 'hide' | 'restart';

function reducer(state: GameState, action: Action): GameState {
  switch (action) {
    case 'left':
      return moveLeft(state);
    case 'right':
      return moveRight(state);
    case 'rotate':
      return rotate(state);
    case 'soft':
      return softDrop(state);
    case 'hard':
      return hardDrop(state);
    case 'tick':
      return tick(state);
    case 'toggle':
      return togglePause(state);
    case 'hide':
      return state.status === 'playing' ? togglePause(state) : state;
    case 'restart':
      return newGame();
  }
}

const COLORS: Record<Kind, string> = {
  I: 'bg-cyan-400',
  O: 'bg-yellow-300',
  T: 'bg-purple-400',
  S: 'bg-green-400',
  Z: 'bg-red-400',
  J: 'bg-blue-400',
  L: 'bg-orange-400',
};

const controlButton =
  'min-h-14 flex-1 rounded-2xl bg-amber-300 px-3 text-xl font-extrabold text-blue-950 [touch-action:manipulation]';
const secondaryButton =
  'min-h-14 flex-1 rounded-2xl bg-white/15 px-3 text-xl font-semibold [touch-action:manipulation]';

/** The Tetris screen: owns the fall timer and the key listeners, and cleans both up. */
export function TetrisScreen({ onBack }: { onBack: () => void }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => newGame());
  const { status, lines } = state;
  const interval = dropIntervalMs(lines);

  // Gravity: runs only while playing; re-created when the speed changes.
  useEffect(() => {
    if (status !== 'playing') return;
    const id = setInterval(() => dispatch('tick'), interval);
    return () => clearInterval(id);
  }, [status, interval]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      switch (event.key) {
        case 'ArrowLeft':
          dispatch('left');
          break;
        case 'ArrowRight':
          dispatch('right');
          break;
        case 'ArrowDown':
          dispatch('soft');
          break;
        case 'ArrowUp':
          if (!event.repeat) dispatch('rotate');
          break;
        case ' ':
          if (!event.repeat) dispatch('hard');
          break;
        case 'p':
        case 'P':
          if (!event.repeat) dispatch('toggle');
          return;
        default:
          return;
      }
      event.preventDefault();
    };
    // A focused button would also click on Space keyup; the game owns Space.
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === ' ') event.preventDefault();
    };
    const onVisibility = () => {
      if (document.hidden) dispatch('hide');
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const cells = cellsOf(state);
  const signature = cells.map((row) => row.map((c) => c ?? '.').join('')).join('');
  const preview = new Set(previewCells(state.next).map(([x, y]) => `${x},${y}`));

  return (
    <section aria-labelledby="tetris-title" className="flex w-full max-w-sm flex-col items-center gap-3">
      <h1 id="tetris-title" className="text-3xl font-extrabold">
        {TITLE}
      </h1>
      <div className="flex w-full items-start justify-center gap-4">
        <div className="relative" style={{ height: 'min(50dvh, 26rem)', aspectRatio: '1 / 2' }}>
          <div
            role="img"
            aria-label={BOARD_LABEL}
            data-testid="tetris-board"
            data-cells={signature}
            data-piece={state.piece.kind}
            className="grid h-full w-full gap-px overflow-hidden rounded-lg bg-white/10 p-px [touch-action:none]"
            style={{
              gridTemplateColumns: `repeat(${BOARD_WIDTH}, 1fr)`,
              gridTemplateRows: `repeat(${BOARD_HEIGHT}, 1fr)`,
            }}
          >
            {cells.flatMap((row, y) =>
              row.map((cell, x) => (
                <div key={`${x},${y}`} className={cell ? COLORS[cell] : 'bg-blue-950'} />
              )),
            )}
          </div>
          {status === 'over' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-lg bg-blue-950/85 p-2">
              <p className="text-2xl font-extrabold">{GAME_OVER}</p>
              <button type="button" onClick={() => dispatch('restart')} className={controlButton}>
                {NEW_GAME}
              </button>
            </div>
          )}
        </div>
        <div className="flex flex-col items-center gap-4 text-xl">
          <div className="flex flex-col items-center">
            <span className="font-semibold">{LINES_LABEL}</span>
            <span data-testid="tetris-lines" className="text-4xl font-extrabold">
              {lines}
            </span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <span className="font-semibold">{NEXT_LABEL}</span>
            <div role="img" aria-label={NEXT_PIECE_LABEL} className="grid grid-cols-4 gap-px">
              {Array.from({ length: 16 }, (_, i) => {
                const x = i % 4;
                const y = Math.floor(i / 4);
                return (
                  <div
                    key={i}
                    className={`size-4 ${preview.has(`${x},${y}`) ? COLORS[state.next] : 'bg-transparent'}`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>
      <div className="flex w-full flex-col gap-2">
        <div className="flex gap-2">
          <button type="button" onClick={() => dispatch('left')} className={controlButton}>
            {LEFT}
          </button>
          <button type="button" onClick={() => dispatch('rotate')} className={controlButton}>
            {ROTATE}
          </button>
          <button type="button" onClick={() => dispatch('right')} className={controlButton}>
            {RIGHT}
          </button>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => dispatch('soft')} className={controlButton}>
            {SOFT_DROP}
          </button>
          <button type="button" onClick={() => dispatch('hard')} className={controlButton}>
            {HARD_DROP}
          </button>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => dispatch('toggle')}
            disabled={status === 'over'}
            className={`${secondaryButton} disabled:opacity-50`}
          >
            {status === 'paused' ? RESUME : PAUSE}
          </button>
          <button type="button" onClick={onBack} className={secondaryButton}>
            {BACK}
          </button>
        </div>
      </div>
    </section>
  );
}
