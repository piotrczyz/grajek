interface BeatBarProps {
  beats?: number;
  /** 1-based index of the beat that sounds now, or null. */
  current: number | null;
  label: string;
  'data-testid'?: string;
}

/** One segment per beat of the bar; the current one is dark. */
export function BeatBar({ beats = 4, current, label, ...rest }: BeatBarProps) {
  return (
    <div role="img" aria-label={label} {...rest} className="mt-[17px] mb-[3px] flex gap-[5px]">
      {Array.from({ length: beats }, (_, i) => (
        <i
          key={i}
          className={`h-[6px] flex-1 rounded-[4px] ${current === i + 1 ? 'bg-ink' : 'bg-pulse'}`}
        />
      ))}
    </div>
  );
}
