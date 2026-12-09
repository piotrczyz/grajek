import type { ReactNode } from 'react';

/** A vertical stack of buttons or links with the 8 px gap of the atlas. */
export function ActionList({ children }: { children: ReactNode }) {
  return <div className="my-2 flex flex-col gap-2">{children}</div>;
}
