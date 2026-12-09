export interface ToggleOption {
  value: string;
  label: string;
}

interface ToggleGroupProps {
  label: string;
  options: readonly ToggleOption[];
  selected: ReadonlySet<string>;
  onToggle: (value: string) => void;
}

/** A group of buttons, each on or off (`aria-pressed`). */
export function ToggleGroup({ label, options, selected, onToggle }: ToggleGroupProps) {
  return (
    <div role="group" aria-label={label} className="my-3 flex flex-wrap gap-2">
      {options.map((option) => {
        const on = selected.has(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(option.value)}
            className={`min-h-[47px] min-w-[47px] rounded-atlas-button border px-3 font-bold ${
              on ? 'border-transparent bg-(--atlas-accent) text-atlas-ink' : 'border-(--atlas-outline) bg-transparent text-inherit'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
