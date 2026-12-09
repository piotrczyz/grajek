import type { ReactNode } from 'react';
import type { Passthrough } from './types.ts';

interface AtlasStatusBarProps extends Passthrough {
  children: ReactNode;
}

/**
 * A strip in normal flow below the atlas frame (for example the update bar): it never covers the
 * screen actions, and keeps clear of the bottom safe area.
 */
export function AtlasStatusBar({ children, ...rest }: AtlasStatusBarProps) {
  return (
    <div {...rest} className="atlas-status-bar">
      {children}
    </div>
  );
}
