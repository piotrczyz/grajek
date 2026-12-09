// Pure Tetris rules: immutable state, every action returns a new state.
// Nothing here touches the DOM, timers or storage (the screen owns those).

export const BOARD_WIDTH = 10;
export const BOARD_HEIGHT = 20;

export const KINDS = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'] as const;
export type Kind = (typeof KINDS)[number];

export type Cell = Kind | null;
export type Board = readonly (readonly Cell[])[];
export type Status = 'playing' | 'paused' | 'over';

export interface Piece {
  kind: Kind;
  rotation: number;
  x: number;
  y: number;
}

export interface GameState {
  board: Board;
  piece: Piece;
  next: Kind;
  lines: number;
  status: Status;
  /** Kinds still to come from the current bag (7-bag randomiser). */
  bag: readonly Kind[];
  random: () => number;
}

type Offset = readonly [number, number];

// Shapes in a square box, as rows of the rotation 0; the other rotations are derived.
const SHAPES: Record<Kind, readonly string[]> = {
  I: ['....', 'XXXX', '....', '....'],
  O: ['XX', 'XX'],
  T: ['.X.', 'XXX', '...'],
  S: ['.XX', 'XX.', '...'],
  Z: ['XX.', '.XX', '...'],
  J: ['X..', 'XXX', '...'],
  L: ['..X', 'XXX', '...'],
};

function toOffsets(rows: readonly string[]): Offset[] {
  const out: Offset[] = [];
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === 'X') out.push([x, y]);
    });
  });
  return out;
}

function rotateClockwise(rows: readonly string[]): string[] {
  const n = rows.length;
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => rows[n - 1 - x]![y]!).join(''));
}

function rotationsOf(kind: Kind): readonly (readonly Offset[])[] {
  const all: Offset[][] = [];
  let rows = SHAPES[kind];
  for (let r = 0; r < 4; r += 1) {
    all.push(toOffsets(rows));
    rows = rotateClockwise(rows);
  }
  return all;
}

const ROTATIONS: Record<Kind, readonly (readonly Offset[])[]> = {
  I: rotationsOf('I'),
  O: rotationsOf('O'),
  T: rotationsOf('T'),
  S: rotationsOf('S'),
  Z: rotationsOf('Z'),
  J: rotationsOf('J'),
  L: rotationsOf('L'),
};

function cellsOfPiece(piece: Piece): Offset[] {
  return ROTATIONS[piece.kind][piece.rotation % 4]!.map(([dx, dy]) => [piece.x + dx, piece.y + dy] as const);
}

function collides(board: Board, piece: Piece): boolean {
  return cellsOfPiece(piece).some(([x, y]) => {
    if (x < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT) return true;
    if (y < 0) return false;
    return board[y]![x] !== null;
  });
}

function emptyBoard(): Board {
  return Array.from({ length: BOARD_HEIGHT }, () => Array<Cell>(BOARD_WIDTH).fill(null));
}

function shuffled(random: () => number): Kind[] {
  const kinds = [...KINDS];
  for (let i = kinds.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [kinds[i], kinds[j]] = [kinds[j]!, kinds[i]!];
  }
  return kinds;
}

function draw(bag: readonly Kind[], random: () => number): { kind: Kind; bag: readonly Kind[] } {
  const source = bag.length > 0 ? bag : shuffled(random);
  return { kind: source[0]!, bag: source.slice(1) };
}

function spawn(kind: Kind): Piece {
  return { kind, rotation: 0, x: Math.floor((BOARD_WIDTH - SHAPES[kind][0]!.length) / 2), y: 0 };
}

export function newGame(random: () => number = Math.random): GameState {
  const first = draw([], random);
  const second = draw(first.bag, random);
  return {
    board: emptyBoard(),
    piece: spawn(first.kind),
    next: second.kind,
    lines: 0,
    status: 'playing',
    bag: second.bag,
    random,
  };
}

/** Merge the piece into the board, clear full rows, bring in the next piece (or end the game). */
function lock(state: GameState): GameState {
  const rows = state.board.map((row) => [...row]);
  for (const [x, y] of cellsOfPiece(state.piece)) {
    if (y >= 0) rows[y]![x] = state.piece.kind;
  }
  const kept = rows.filter((row) => row.some((c) => c === null));
  const cleared = rows.length - kept.length;
  const board: Board = [
    ...Array.from({ length: cleared }, () => Array<Cell>(BOARD_WIDTH).fill(null)),
    ...kept,
  ];
  const upcoming = draw(state.bag, state.random);
  const piece = spawn(state.next);
  return {
    ...state,
    board,
    piece,
    next: upcoming.kind,
    bag: upcoming.bag,
    lines: state.lines + cleared,
    status: collides(board, piece) ? 'over' : 'playing',
  };
}

function shift(state: GameState, dx: number): GameState {
  if (state.status !== 'playing') return state;
  const piece = { ...state.piece, x: state.piece.x + dx };
  return collides(state.board, piece) ? state : { ...state, piece };
}

export const moveLeft = (state: GameState): GameState => shift(state, -1);
export const moveRight = (state: GameState): GameState => shift(state, 1);

/** Rotate clockwise; if blocked, try one cell left and then one cell right (simple wall kick). */
export function rotate(state: GameState): GameState {
  if (state.status !== 'playing') return state;
  const rotation = (state.piece.rotation + 1) % 4;
  for (const dx of [0, -1, 1]) {
    const piece = { ...state.piece, rotation, x: state.piece.x + dx };
    if (!collides(state.board, piece)) return { ...state, piece };
  }
  return state;
}

/** One row down; the piece locks when it cannot move. */
export function softDrop(state: GameState): GameState {
  if (state.status !== 'playing') return state;
  const piece = { ...state.piece, y: state.piece.y + 1 };
  return collides(state.board, piece) ? lock(state) : { ...state, piece };
}

export const tick = softDrop;

/** Drop to the floor and lock at once. */
export function hardDrop(state: GameState): GameState {
  if (state.status !== 'playing') return state;
  let piece = state.piece;
  for (;;) {
    const lower = { ...piece, y: piece.y + 1 };
    if (collides(state.board, lower)) break;
    piece = lower;
  }
  return lock({ ...state, piece });
}

export function togglePause(state: GameState): GameState {
  if (state.status === 'playing') return { ...state, status: 'paused' };
  if (state.status === 'paused') return { ...state, status: 'playing' };
  return state;
}

/** Level rises every 10 lines; the fall interval shrinks from 800 ms to a floor of 100 ms. */
export function dropIntervalMs(lines: number): number {
  return Math.max(100, 800 - Math.floor(lines / 10) * 70);
}

/** The board with the active piece merged in, for rendering. */
export function cellsOf(state: GameState): Board {
  const rows = state.board.map((row) => [...row]);
  for (const [x, y] of cellsOfPiece(state.piece)) {
    if (y >= 0 && y < BOARD_HEIGHT && x >= 0 && x < BOARD_WIDTH) rows[y]![x] = state.piece.kind;
  }
  return rows;
}

/** The cells of a kind in its spawn rotation as `[x, y]` pairs, for the next-piece preview. */
export function previewCells(kind: Kind): readonly Offset[] {
  return ROTATIONS[kind][0]!;
}
