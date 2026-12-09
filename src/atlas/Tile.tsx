import type { ReactNode } from 'react';

interface TileProps {
  icon?: ReactNode;
  title: string;
  caption?: string;
  tone: 'clay' | 'sky';
  onClick: () => void;
}

const TONE = { clay: 'bg-atlas-clay', sky: 'bg-atlas-sky' };

/** A mode tile of the start screen: a button with an icon, a title and a caption. */
export function Tile({ icon, title, caption, tone, onClick }: TileProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`block min-h-[47px] rounded-atlas-tile p-4 text-left text-atlas-ink ${TONE[tone]}`}
    >
      {icon ? (
        <em aria-hidden="true" className="block h-[42px] text-[28px] not-italic">
          {icon}
        </em>
      ) : null}
      <b className="block text-[23px] tracking-[-0.06em]">{title}</b>{' '}
      {caption ? <small className="text-[13px]">{caption}</small> : null}
    </button>
  );
}

/** Two tiles side by side with an 8 px gap. */
export function TileGrid({ children }: { children: ReactNode }) {
  return <div className="my-2 grid grid-cols-2 gap-2">{children}</div>;
}
