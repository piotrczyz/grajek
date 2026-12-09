import type { ReactNode } from 'react';

/** The paragraph under a title. */
export function Lead({ children }: { children: ReactNode }) {
  return <p className="my-[9px] opacity-[0.86]">{children}</p>;
}
