import type { ReactNode } from 'react';
import type { Passthrough } from './types.ts';

interface NoticeProps extends Omit<Passthrough, 'role'> {
  tone?: 'info' | 'warn';
  role?: 'status' | 'alert';
  /** Keep an empty live region in the DOM, so a message added later is announced. */
  live?: boolean;
  children?: ReactNode;
}

const TONE = { info: 'bg-atlas-notice text-atlas-notice-ink', warn: 'bg-atlas-notice text-atlas-notice-ink border-l-4 border-atlas-focus' };

/** An inline message. Empty and not `live` it renders nothing; empty and `live` it is an invisible live region. */
export function Notice({ tone = 'info', role = 'status', live = false, children, ...rest }: NoticeProps) {
  const empty = children === undefined || children === null || children === false || children === '';
  if (empty) return live ? <div role={role} {...rest} /> : null;
  return (
    <div role={role} {...rest} className={`my-3 rounded-atlas-field px-[15px] py-3 ${TONE[tone]}`}>
      {children}
    </div>
  );
}
