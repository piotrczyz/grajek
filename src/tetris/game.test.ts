import { describe, expect, it } from 'vitest';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  KINDS,
  cellsOf,
  dropIntervalMs,
  hardDrop,
  moveLeft,
  moveRight,
  newGame,
  rotate,
  softDrop,
  tick,
  togglePause,
  type Board,
  type Cell,
  type GameState,
  type Kind,
} from './game.ts';

/** Deterministic random: always 0 keeps the identity-ish shuffle, so the bag order is fixed. */
const zero = () => 0;

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function withBoard(state: GameState, rows: Record<number, string>): GameState {
  const board: Cell[][] = Array.from({ length: BOARD_HEIGHT }, () => Array<Cell>(BOARD_WIDTH).fill(null));
  for (const [y, row] of Object.entries(rows)) {
    [...row].forEach((ch, x) => {
      if (ch !== '.') board[Number(y)]![x] = 'I';
    });
  }
  return { ...state, board };
}

function withPiece(state: GameState, kind: Kind, x: number, y: number, rotation = 0): GameState {
  return { ...state, piece: { kind, rotation, x, y } };
}

const filled = (board: Board) => board.flat().filter((c) => c !== null).length;

describe('newGame', () => {
  it('starts playing with an empty board, 0 lines and a 10x20 grid', () => {
    const g = newGame(zero);
    expect(g.status).toBe('playing');
    expect(g.lines).toBe(0);
    expect(g.board).toHaveLength(BOARD_HEIGHT);
    expect(g.board.every((row) => row.length === BOARD_WIDTH && row.every((c) => c === null))).toBe(true);
  });

  it('yields each of the seven kinds once per seven pieces (7-bag)', () => {
    let g = newGame(seeded(7));
    const seen: Kind[] = [g.piece.kind, g.next];
    let prev = g.piece;
    // Hard drops on an empty-ish board: clear it between drops so the game never ends.
    while (seen.length < 14) {
      g = hardDrop(g);
      if (g.piece !== prev) seen.push(g.next);
      prev = g.piece;
      g = { ...g, board: withBoard(g, {}).board };
    }
    for (const start of [0, 7]) {
      expect([...seen.slice(start, start + 7)].sort()).toEqual([...KINDS].sort());
    }
  });
});

describe('movement and collision', () => {
  it('stops at the left and right walls', () => {
    let g = withPiece(newGame(zero), 'O', 4, 0);
    for (let i = 0; i < 20; i += 1) g = moveLeft(g);
    expect(g.piece.x).toBe(0);
    for (let i = 0; i < 20; i += 1) g = moveRight(g);
    expect(g.piece.x).toBe(BOARD_WIDTH - 2);
  });

  it('lands on the floor, locks and spawns the next piece', () => {
    let g = withPiece(newGame(zero), 'O', 4, BOARD_HEIGHT - 3);
    const next = g.next;
    g = softDrop(g);
    expect(g.piece.y).toBe(BOARD_HEIGHT - 2);
    g = softDrop(g);
    expect(g.piece.kind).toBe(next);
    expect(filled(g.board)).toBe(4);
    expect(g.board[BOARD_HEIGHT - 1]![4]).toBe('O');
  });

  it('is blocked by locked cells', () => {
    const g = withPiece(withBoard(newGame(zero), { 4: '.....X....' }), 'O', 6, 4);
    expect(moveLeft(g).piece.x).toBe(6);
    expect(moveRight(g).piece.x).toBe(7);
  });
});

describe('rotation', () => {
  it('rotates in place', () => {
    const g = rotate(withPiece(newGame(zero), 'T', 3, 5));
    expect(g.piece.rotation).toBe(1);
    expect(g.piece.x).toBe(3);
  });

  it('kicks one cell left when rotating against the right wall', () => {
    // Vertical I (rotation 1) occupies column x+2; at x=7 that is column 9. Rotating back to
    // horizontal (rotation 2 row y+2 spans x..x+3) would overflow at x=7, so it kicks left.
    const g = rotate(withPiece(newGame(zero), 'I', 7, 5, 1));
    expect(g.piece.rotation).toBe(2);
    expect(g.piece.x).toBe(6);
  });

  it('kicks one cell right when rotating against the left wall', () => {
    // Vertical I (rotation 3) occupies column x+1; at x=-1 that is column 0. Horizontal
    // (rotation 0, row y+1, columns x..x+3) would start at column -1, so it kicks right.
    const g = rotate(withPiece(newGame(zero), 'I', -1, 5, 3));
    expect(g.piece.rotation).toBe(0);
    expect(g.piece.x).toBe(0);
  });

  it('does not rotate when blocked on every try', () => {
    // A T whose only free cells are its own: every rotation and kick collides.
    const g = withPiece(
      withBoard(newGame(zero), {
        3: 'XXXXXXXXXX',
        4: 'XXXXXXXXXX',
        5: 'XXXX.XXXXX',
        6: 'XXX...XXXX',
        7: 'XXXXXXXXXX',
      }),
      'T',
      3,
      5,
    );
    expect(rotate(g)).toBe(g);
  });
});

describe('hard drop and line clears', () => {
  it('hard drop lands at the bottom and locks', () => {
    const g = hardDrop(withPiece(newGame(zero), 'O', 0, 0));
    expect(g.board[BOARD_HEIGHT - 1]![0]).toBe('O');
    expect(g.board[BOARD_HEIGHT - 2]![1]).toBe('O');
  });

  it('clears one full row and counts it', () => {
    let g = withBoard(newGame(zero), { [BOARD_HEIGHT - 1]: '..XXXXXXXX' });
    g = hardDrop(withPiece(g, 'O', 0, 0));
    expect(g.lines).toBe(1);
    // The O's upper half falls one row.
    expect(g.board[BOARD_HEIGHT - 1]!.filter((c) => c !== null)).toHaveLength(2);
    expect(filled(g.board)).toBe(2);
  });

  it('clears four rows at once with a vertical I', () => {
    const rows: Record<number, string> = {};
    for (let y = BOARD_HEIGHT - 4; y < BOARD_HEIGHT; y += 1) rows[y] = 'XXXXXXXXX.';
    let g = withBoard(newGame(zero), rows);
    g = hardDrop(withPiece(g, 'I', 7, 0, 1)); // vertical I at column 9
    expect(g.lines).toBe(4);
    expect(filled(g.board)).toBe(0);
  });

  it('speeds up every ten lines down to a 100 ms floor', () => {
    expect(dropIntervalMs(0)).toBe(800);
    expect(dropIntervalMs(9)).toBe(800);
    expect(dropIntervalMs(10)).toBeLessThan(800);
    expect(dropIntervalMs(10_000)).toBe(100);
  });
});

describe('game over', () => {
  it('ends when the next piece cannot spawn', () => {
    const rows: Record<number, string> = {};
    for (let y = 2; y < BOARD_HEIGHT; y += 1) rows[y] = 'XXXXXXXXX.';
    rows[0] = '...XXXX...';
    rows[1] = '...XXXX...';
    let g = withBoard(newGame(zero), rows);
    g = withPiece(g, 'O', 8, 0); // sits at columns 8-9, rows 0-1; below is filled at column 8
    g = tick(g);
    expect(g.status).toBe('over');
    expect(tick(g)).toBe(g);
  });
});

describe('pause', () => {
  it('freezes every action and resumes', () => {
    const g = togglePause(newGame(zero));
    expect(g.status).toBe('paused');
    for (const action of [moveLeft, moveRight, rotate, softDrop, hardDrop, tick]) {
      expect(action(g)).toBe(g);
    }
    expect(togglePause(g).status).toBe('playing');
  });

  it('does not unpause a finished game', () => {
    const over: GameState = { ...newGame(zero), status: 'over' };
    expect(togglePause(over)).toBe(over);
  });
});

describe('cellsOf', () => {
  it('merges the active piece into the board for rendering', () => {
    const g = withPiece(newGame(zero), 'O', 4, 0);
    expect(filled(g.board)).toBe(0);
    const cells = cellsOf(g);
    expect(filled(cells)).toBe(4);
    expect(cells[0]![4]).toBe('O');
  });
});
