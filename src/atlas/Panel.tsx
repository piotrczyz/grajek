import type { ReactNode } from 'react';
import type { Passthrough } from './types.ts';

type Tone = 'accent' | 'light' | 'plain';

const TONE: Record<Tone, string> = {
  accent: 'bg-(--atlas-accent) text-atlas-ink',
  light: 'bg-atlas-milk text-atlas-ink',
  plain: 'border border-(--atlas-outline)',
};

interface PanelProps extends Passthrough {
  tone?: Tone;
  as?: 'div' | 'section';
  children: ReactNode;
}

/** A rounded block: accent (like Art), light (milk) or plain (outlined). */
export function Panel({ tone = 'accent', as: Tag = 'div', children, ...rest }: PanelProps) {
  return (
    <Tag {...rest} className={`relative my-3 overflow-hidden rounded-atlas-art p-5 ${TONE[tone]}`}>
      {children}
    </Tag>
  );
}
