import { act, fireEvent, render, screen } from '@testing-library/react';
import type { RegisterSWOptions } from 'virtual:pwa-register';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DesignProvider } from '../design-choice/index.ts';
import { holdUnsavedWork } from './unsavedWork.ts';
import { UpdateBanner } from './UpdateBanner.tsx';
import { registerAppUpdates } from './updates.ts';

let stop: () => void = () => {};
let release: () => void = () => {};

afterEach(() => {
  release();
  act(() => stop());
});

function setupUpdates() {
  const reload = vi.fn();
  let options: RegisterSWOptions = {};
  stop = registerAppUpdates({
    registerSW: (opts) => {
      options = opts;
    },
    document: new EventTarget() as unknown as Document,
    setInterval: () => 0,
    clearInterval: () => {},
    reload,
    isOnline: () => true,
    now: () => 0,
  });
  return { reload, activate: () => act(() => options.onNeedReload?.()) };
}

const renderAtlas = () =>
  render(
    <DesignProvider initialDesign="atlas">
      <UpdateBanner />
    </DesignProvider>,
  );

describe('UpdateBanner, atlas look', () => {
  it('stays hidden while no update is pending', () => {
    setupUpdates();
    renderAtlas();
    expect(screen.queryByText('Jest nowa wersja')).not.toBeInTheDocument();
  });

  it('shows the copy in a status strip and "Odśwież" reloads', () => {
    const { activate, reload } = setupUpdates();
    const { container } = renderAtlas();
    release = holdUnsavedWork();
    activate();

    expect(screen.getByRole('status')).toHaveTextContent('Jest nowa wersja');
    expect(container.querySelector('.atlas-status-bar')).not.toBeNull();
    expect(container.querySelector('.fixed')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Odśwież' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
