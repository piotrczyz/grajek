import type { ReactNode } from 'react';
import type { Passthrough } from './types.ts';

interface ArtProps extends Passthrough {
  kicker?: string;
  /** The big element of the screen. */
  value: ReactNode;
  /** Caption, or a slot for a BeatBar or a Waveform. */
  children?: ReactNode;
  rings?: boolean;
  as?: 'div' | 'section';
}

/** The accent-coloured art card: kicker, a big value and a caption. */
export function Art({ kicker, value, children, rings = false, as: Tag = 'div', ...rest }: ArtProps) {
  return (
    <Tag
      {...rest}
      className={`relative my-3 overflow-hidden rounded-atlas-art bg-(--atlas-accent) p-5 text-atlas-ink ${rings ? 'atlas-rings' : ''}`}
    >
      {kicker ? (
        <div className="font-atlas-mono text-[11px] leading-snug font-bold tracking-[0.095em] uppercase">{kicker}</div>
      ) : null}
      <strong className="my-[7px] block text-[clamp(42px,12vw,75px)] leading-[1.05] font-extrabold tracking-[-0.075em]">
        {value}
      </strong>
      {children}
    </Tag>
  );
}
