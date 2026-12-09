interface WaveformProps {
  bars?: number;
}

/** A decorative waveform (the same shape every time). */
export function Waveform({ bars = 35 }: WaveformProps) {
  return (
    <div aria-hidden="true" className="flex h-[65px] items-center gap-[3px]">
      {Array.from({ length: bars }, (_, i) => (
        <i
          key={i}
          className="flex-1 rounded-[4px] bg-current"
          style={{ height: `${12 + Math.abs(Math.sin(i * 1.6) * Math.cos(i * 0.39)) * 47}px` }}
        />
      ))}
    </div>
  );
}
