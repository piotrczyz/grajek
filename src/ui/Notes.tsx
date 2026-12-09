import type { ReactNode } from 'react';
import type { Passthrough } from './types.ts';

type NotesProps = Omit<Passthrough, 'role'> & { items?: readonly string[]; children?: ReactNode };

/** The big line of chord tones (atlas `.notes`): a list of `items` joined by spaces, or `children`. */
export function Notes({ items, children, ...rest }: NotesProps) {
  return (
    <p {...rest} className="my-[9px] text-[28px] leading-tight font-[720] tracking-[0.05em]">
      {items ? items.join(' ') : children}
    </p>
  );
}
