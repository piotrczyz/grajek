import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Design } from './design.ts';
import type { DesignStore } from './designStore.ts';
import { DesignProvider } from './DesignProvider.tsx';
import { useDesign, useSetDesign } from './useDesign.ts';

function Probe() {
  const design = useDesign();
  const setDesign = useSetDesign();
  return (
    <div>
      <p data-testid="design">{design}</p>
      <button onClick={() => setDesign('atlas')}>atlas</button>
      <button onClick={() => setDesign('poster')}>poster</button>
    </div>
  );
}

function storeOf(load: () => Promise<Design>, save: DesignStore['save'] = () => Promise.resolve()): DesignStore {
  return { load, save: vi.fn(save) };
}

afterEach(() => {
  vi.useRealTimers();
  delete document.documentElement.dataset.design;
});

describe('DesignProvider', () => {
  it('is poster without a provider', () => {
    render(<Probe />);
    expect(screen.getByTestId('design')).toHaveTextContent('poster');
  });

  it('renders nothing until the stored choice is read, then applies it', async () => {
    let resolve!: (design: Design) => void;
    const store = storeOf(() => new Promise<Design>((r) => (resolve = r)));
    render(
      <DesignProvider store={store}>
        <Probe />
      </DesignProvider>,
    );
    expect(screen.queryByTestId('design')).not.toBeInTheDocument();
    await act(async () => resolve('atlas'));
    expect(screen.getByTestId('design')).toHaveTextContent('atlas');
    expect(document.documentElement.dataset.design).toBe('atlas');
  });

  it('shows poster for an unknown stored value (the store parses it)', async () => {
    render(
      <DesignProvider store={storeOf(() => Promise.resolve('poster'))}>
        <Probe />
      </DesignProvider>,
    );
    expect(await screen.findByTestId('design')).toHaveTextContent('poster');
    expect(document.documentElement.dataset.design).toBe('poster');
  });

  it('falls back to poster after 500 ms and still applies a late result', async () => {
    vi.useFakeTimers();
    let resolve!: (design: Design) => void;
    const store = storeOf(() => new Promise<Design>((r) => (resolve = r)));
    render(
      <DesignProvider store={store}>
        <Probe />
      </DesignProvider>,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(screen.getByTestId('design')).toHaveTextContent('poster');
    await act(async () => resolve('atlas'));
    expect(screen.getByTestId('design')).toHaveTextContent('atlas');
  });

  it('switches every consumer and html[data-design] at once, and saves', async () => {
    const store = storeOf(() => Promise.resolve('poster'));
    render(
      <DesignProvider store={store}>
        <Probe />
      </DesignProvider>,
    );
    await screen.findByTestId('design');
    await act(async () => screen.getByRole('button', { name: 'atlas' }).click());
    expect(screen.getByTestId('design')).toHaveTextContent('atlas');
    expect(document.documentElement.dataset.design).toBe('atlas');
    expect(store.save).toHaveBeenCalledWith('atlas');
  });

  it('keeps the choice for the session when the save fails', async () => {
    const store = storeOf(
      () => Promise.resolve('poster'),
      () => Promise.reject(new Error('quota')),
    );
    render(
      <DesignProvider store={store}>
        <Probe />
      </DesignProvider>,
    );
    await screen.findByTestId('design');
    await act(async () => screen.getByRole('button', { name: 'atlas' }).click());
    expect(screen.getByTestId('design')).toHaveTextContent('atlas');
  });

  it('renders at once and never reads with initialDesign', () => {
    const store = storeOf(() => Promise.resolve('poster'));
    const load = vi.spyOn(store, 'load');
    render(
      <DesignProvider store={store} initialDesign="atlas">
        <Probe />
      </DesignProvider>,
    );
    expect(screen.getByTestId('design')).toHaveTextContent('atlas');
    expect(load).not.toHaveBeenCalled();
  });
});
