import { useId, type KeyboardEvent } from 'react';
import { moveRadioChoice } from './radioKeys.ts';

export interface ChoiceOption {
  value: string;
  label: string;
  description?: string;
  /** The radio's accessible name when it must differ from the visible text (e.g. the description is a hint). */
  accessibleName?: string;
}

interface ChoiceGroupProps {
  label: string;
  options: readonly ChoiceOption[];
  value: string | null;
  onChange: (value: string) => void;
  columns?: 1 | 2 | 3 | 4;
  /** Visually hide the label (it stays the group's accessible name). */
  labelHidden?: boolean;
}

const COLUMNS = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4' } as const;

/** A radiogroup of chips: one is checked; arrow keys move the choice. */
export function ChoiceGroup({ label, options, value, onChange, columns = 2, labelHidden = false }: ChoiceGroupProps) {
  const labelId = useId();
  const checkedIndex = options.findIndex((o) => o.value === value);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    moveRadioChoice(event, index, options.length, (target) => {
      const next = options[target];
      if (next) onChange(next.value);
    });
  };

  return (
    <div className="my-3">
      <div id={labelId} className={labelHidden ? 'sr-only' : 'mb-[5px] font-semibold'}>
        {label}
      </div>
      <div role="radiogroup" aria-labelledby={labelId} className={`grid gap-2 ${COLUMNS[columns]}`}>
        {options.map((option, index) => {
          const checked = option.value === value;
          const tabbable = checked || (checkedIndex === -1 && index === 0);
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-label={option.accessibleName}
              tabIndex={tabbable ? 0 : -1}
              onClick={() => onChange(option.value)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={`min-h-[47px] rounded-atlas-button border px-3 py-2 text-center font-bold ${
                checked
                  ? 'border-transparent bg-(--atlas-accent) text-atlas-ink'
                  : 'border-(--atlas-outline) bg-transparent text-inherit'
              }`}
            >
              {option.label}
              {option.description ? (
                <span className="block text-[13px] font-normal">{option.description}</span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
