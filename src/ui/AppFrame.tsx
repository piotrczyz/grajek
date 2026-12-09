import type { ReactNode } from 'react';
import { KickerContext } from './kicker.ts';
import type { Mode } from './mode.ts';

interface AppFrameProps {
  mode: Mode;
  /** The home control of the top bar; absent on the start screen, which shows the "Start" kicker instead. */
  home?: { label: string; onClick: () => void };
  /** Default kicker for ScreenHeader (the shell passes the route's). */
  kicker?: string;
  /** Mode-themed strip below the card (the shell puts the update bar here), so its buttons resolve the mode tokens. */
  status?: ReactNode;
  children: ReactNode;
}

/**
 * The phone card around every screen: top bar ("/// Grajek" and the home control), the
 * mode accent (`data-mode`, read through `var(--accent)`) and the safe-area padding.
 * Renders the app's one `<main>` landmark.
 */
export function AppFrame({ mode, home, kicker, status, children }: AppFrameProps) {
  return (
    <div data-mode={mode} className="ui-frame-root">
      <main className="ui-frame">
        <div className="mb-[26px] flex items-center justify-between gap-3">
          <span className="text-[26px] leading-none font-extrabold tracking-[-0.08em]">
            <i className="text-logo-mark not-italic">///</i> Grajek
          </span>
          {home ? (
            <button
              type="button"
              onClick={home.onClick}
              className="min-h-[47px] rounded-button border border-(--outline-color) bg-transparent px-3 text-[13px] font-semibold text-inherit"
            >
              {home.label}
            </button>
          ) : (
            <span data-kicker="Start" className="ui-kicker font-mono text-[11px] font-bold tracking-[0.095em] uppercase" />
          )}
        </div>
        <KickerContext.Provider value={kicker}>{children}</KickerContext.Provider>
      </main>
      {status}
    </div>
  );
}
