import { useId, type KeyboardEvent, type ReactNode } from 'react';
import { moveRadioChoice } from './radioKeys.ts';

export interface ChoiceGridItem {
  id: string;
  label: string;
  icon?: ReactNode;
}

type ChoiceGridProps = { items: readonly ChoiceGridItem[]; label?: string } & (
  | { onPick: (id: string) => void; value?: undefined; onChange?: undefined }
  | { value: string | null; onChange: (id: string) => void; onPick?: undefined }
);

const TILE =
  'flex min-h-[47px] flex-col items-center justify-center gap-1 rounded-atlas-button border px-3 py-3 text-center font-bold';

/**
 * A two-column grid of tiles. With `onPick` each tile is a button and one tap acts;
 * with `value` + `onChange` it is a radiogroup (`label` names it).
 */
export function ChoiceGrid(props: ChoiceGridProps) {
  const labelId = useId();
  const { items, label } = props;
  if (props.onPick) {
    const onPick = props.onPick;
    return (
      <div className="my-3 grid grid-cols-2 gap-2">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onPick(item.id)}
            className={`${TILE} border-(--atlas-outline) bg-transparent text-inherit`}
          >
            {item.icon ? <span aria-hidden="true">{item.icon}</span> : null}
            {item.label}
          </button>
        ))}
      </div>
    );
  }
  const { value, onChange } = props;
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    moveRadioChoice(event, index, items.length, (target) => {
      const next = items[target];
      if (next) onChange(next.id);
    });
  };
  return (
    <div className="my-3">
      {label ? (
        <div id={labelId} className="mb-[5px] font-semibold">
          {label}
        </div>
      ) : null}
      <div role="radiogroup" aria-labelledby={label ? labelId : undefined} className="grid grid-cols-2 gap-2">
        {items.map((item, index) => {
          const checked = item.id === value;
          const tabbable = checked || (value === null && index === 0);
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={tabbable ? 0 : -1}
              onClick={() => onChange(item.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={`${TILE} ${
                checked ? 'border-transparent bg-(--atlas-accent) text-atlas-ink' : 'border-(--atlas-outline) bg-transparent text-inherit'
              }`}
            >
              {item.icon ? <span aria-hidden="true">{item.icon}</span> : null}
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
