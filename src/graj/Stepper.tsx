/** A labelled minus/plus control, shared by the Graj and Dograj screens. */
const stepperButton =
  'min-h-14 min-w-14 rounded-2xl border-2 border-white/40 bg-white/10 text-3xl font-extrabold disabled:opacity-40';

export function Stepper({
  label,
  value,
  downLabel,
  upLabel,
  onDown,
  onUp,
  downDisabled,
  upDisabled,
}: {
  label: string;
  value: string;
  downLabel: string;
  upLabel: string;
  onDown: () => void;
  onUp: () => void;
  downDisabled: boolean;
  upDisabled: boolean;
}) {
  return (
    <div role="group" aria-label={label} className="flex w-full items-center justify-between gap-3">
      <button type="button" aria-label={downLabel} onClick={onDown} disabled={downDisabled} className={stepperButton}>
        −
      </button>
      <div className="flex flex-col">
        <span className="text-lg font-semibold">{label}</span>
        <span data-testid={`${label}-value`} className="text-2xl font-extrabold">
          {value}
        </span>
      </div>
      <button type="button" aria-label={upLabel} onClick={onUp} disabled={upDisabled} className={stepperButton}>
        +
      </button>
    </div>
  );
}
