/** A labelled minus/plus control, shared by the backing track screens. */
const stepperButton =
  'min-h-11 min-w-11 rounded-xl border-2 border-poster-line bg-poster-surface text-2xl font-extrabold disabled:opacity-40';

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
    <div role="group" aria-label={label} className="poster-stepper">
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
