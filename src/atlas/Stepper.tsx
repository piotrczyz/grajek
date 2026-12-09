const STEP_BUTTON =
  'min-h-[47px] min-w-[47px] rounded-atlas-button border border-(--atlas-outline) bg-transparent text-3xl font-extrabold text-inherit';

/** A labelled minus/plus control. */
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
    <div role="group" aria-label={label} className="my-2 flex w-full items-center justify-between gap-3">
      <button type="button" aria-label={downLabel} onClick={onDown} disabled={downDisabled} className={STEP_BUTTON}>
        −
      </button>
      <div className="flex flex-col text-center">
        <span className="text-lg font-semibold">{label}</span>
        <span data-testid={`${label}-value`} className="text-2xl font-extrabold">
          {value}
        </span>
      </div>
      <button type="button" aria-label={upLabel} onClick={onUp} disabled={upDisabled} className={STEP_BUTTON}>
        +
      </button>
    </div>
  );
}
