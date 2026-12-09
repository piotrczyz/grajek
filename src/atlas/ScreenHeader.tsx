import { createElement, useContext, type ReactNode } from 'react';
import { KickerContext } from './kicker.ts';

interface ScreenHeaderProps {
  title: ReactNode;
  /** Mode or group label above the title. Defaults to the one DesignFrame was given. */
  kicker?: string;
  id?: string;
  level?: 1 | 2;
}

/**
 * Kicker plus the screen title. The kicker is drawn from a data attribute with CSS
 * generated content, so it adds no DOM text and the heading stays the accessible name.
 */
export function ScreenHeader({ title, kicker, id, level = 1 }: ScreenHeaderProps) {
  const inherited = useContext(KickerContext);
  const text = kicker ?? inherited;
  return (
    <div className="mb-[19px]">
      {text ? (
        <div
          data-kicker={text}
          className="atlas-kicker font-atlas-mono text-[11px] leading-snug font-bold tracking-[0.095em] uppercase"
        />
      ) : null}
      {createElement(
        `h${level}`,
        { id, className: 'mt-[9px] text-[30px] leading-[1.04] font-extrabold tracking-[-0.065em] min-[700px]:text-[40px]' },
        title,
      )}
    </div>
  );
}
