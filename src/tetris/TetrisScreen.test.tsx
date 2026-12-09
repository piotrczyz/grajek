import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TetrisScreen } from './TetrisScreen.tsx';

const cells = () => screen.getByTestId('tetris-board').getAttribute('data-cells')!;
const firstRow = () => Math.floor(cells().search(/[^.]/) / 10);
const firstCol = () => cells().search(/[^.]/) % 10;

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('TetrisScreen', () => {
  it('shows the title, the board, lines at 0 and the controls', () => {
    render(<TetrisScreen onBack={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Tetris' })).toBeInTheDocument();
    expect(screen.getByTestId('tetris-board')).toHaveAttribute('role', 'img');
    expect(screen.getByTestId('tetris-lines')).toHaveTextContent('0');
    for (const name of ['Lewo', 'Prawo', 'Obróć', 'Niżej', 'Zrzuć', 'Pauza', 'Wróć']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }
  });

  it('drops the piece one row per timer tick', () => {
    render(<TetrisScreen onBack={() => {}} />);
    const row = firstRow();
    advance(800);
    expect(firstRow()).toBe(row + 1);
  });

  it('moves with keys and buttons', () => {
    render(<TetrisScreen onBack={() => {}} />);
    const col = firstCol();
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(firstCol()).toBe(col - 1);
    fireEvent.click(screen.getByRole('button', { name: 'Prawo' }));
    expect(firstCol()).toBe(col);
    const row = firstRow();
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    expect(firstRow()).toBe(row + 1);
    fireEvent.click(screen.getByRole('button', { name: 'Niżej' }));
    expect(firstRow()).toBe(row + 2);
  });

  it('rotates with ArrowUp and the button, ignoring key repeat', () => {
    // 0.99 keeps the bag in order, so the first piece is the I (the O would not visibly rotate).
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    render(<TetrisScreen onBack={() => {}} />);
    const start = cells();
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    const rotated = cells();
    expect(rotated).not.toBe(start);
    fireEvent.keyDown(window, { key: 'ArrowUp', repeat: true });
    expect(cells()).toBe(rotated);
    fireEvent.click(screen.getByRole('button', { name: 'Obróć' }));
    expect(cells()).not.toBe(rotated);
  });

  it('hard drops with Space and the button', () => {
    render(<TetrisScreen onBack={() => {}} />);
    fireEvent.keyDown(window, { key: ' ' });
    // The locked piece sits on the floor: the last board row has cells.
    expect(cells().slice(-10)).toMatch(/[^.]/);
    const afterKey = cells();
    fireEvent.click(screen.getByRole('button', { name: 'Zrzuć' }));
    expect(cells()).not.toBe(afterKey);
  });

  it('pauses (button and P) and resumes', () => {
    render(<TetrisScreen onBack={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Pauza' }));
    const frozen = cells();
    advance(5000);
    expect(cells()).toBe(frozen);
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(cells()).toBe(frozen);
    fireEvent.click(screen.getByRole('button', { name: 'Wznów' }));
    advance(800);
    expect(cells()).not.toBe(frozen);
    fireEvent.keyDown(window, { key: 'p' });
    expect(screen.getByRole('button', { name: 'Wznów' })).toBeInTheDocument();
  });

  it('pauses when the document becomes hidden', () => {
    render(<TetrisScreen onBack={() => {}} />);
    const spy = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    fireEvent(document, new Event('visibilitychange'));
    expect(screen.getByRole('button', { name: 'Wznów' })).toBeInTheDocument();
    spy.mockRestore();
  });

  it('shows "Koniec gry" when the stack reaches the top and "Nowa gra" restarts', () => {
    render(<TetrisScreen onBack={() => {}} />);
    for (let i = 0; i < 40 && !screen.queryByText('Koniec gry'); i += 1) {
      fireEvent.keyDown(window, { key: ' ' });
    }
    expect(screen.getByText('Koniec gry')).toBeInTheDocument();
    const frozen = cells();
    advance(5000);
    expect(cells()).toBe(frozen);
    fireEvent.click(screen.getByRole('button', { name: 'Nowa gra' }));
    expect(screen.queryByText('Koniec gry')).not.toBeInTheDocument();
    expect(screen.getByTestId('tetris-lines')).toHaveTextContent('0');
    expect(firstRow()).toBe(0);
  });

  it('clears its timer and listeners on unmount', () => {
    const { unmount } = render(<TetrisScreen onBack={() => {}} />);
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    const remove = vi.spyOn(window, 'removeEventListener');
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    expect(remove).toHaveBeenCalledWith('keydown', expect.any(Function));
    expect(remove).toHaveBeenCalledWith('keyup', expect.any(Function));
  });

  it('calls onBack from "Wróć"', () => {
    const onBack = vi.fn();
    render(<TetrisScreen onBack={onBack} />);
    fireEvent.click(screen.getByRole('button', { name: 'Wróć' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
