import type { ReactNode } from 'react';
import type { Passthrough } from './types.ts';

/** A list of label/value rows; renders a description list. */
export function RowList({ children, ...rest }: Passthrough & { children: ReactNode }) {
  return (
    <dl {...rest} className="m-0">
      {children}
    </dl>
  );
}

interface RowProps {
  label: ReactNode;
  value: ReactNode;
  /** Test id of the value element. */
  valueTestId?: string;
}

export function Row({ label, value, valueTestId }: RowProps) {
  return (
    <div className="flex justify-between gap-3 border-b border-current/30 py-[11px]">
      <dt>{label}</dt>
      <dd data-testid={valueTestId} className="m-0 text-right font-bold">
        {value}
      </dd>
    </div>
  );
}
