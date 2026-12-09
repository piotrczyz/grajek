import type { ReactNode } from 'react';

export interface WeekStripDay {
  key: string;
  label: string;
  played: boolean;
  today?: boolean;
  /** Spoken name of the day (aria-label of the `<li>`), e.g. "14 października: Dzień z muzyką (dziś)". */
  name?: string;
  /** Makes the day a button (for example "log a past day"); `name` is its accessible name. */
  action?: { name: string; onClick: () => void };
}

interface WeekStripProps {
  days: readonly WeekStripDay[];
  /** Accessible name of the strip, e.g. "Grano w poniedziałek, środę i sobotę". */
  label: string;
}

const CELL = 'flex w-full flex-col items-center rounded-atlas-button px-1 py-2 text-center';

/** Seven days; a played day is marked by a glyph, an underline and a tint, never by colour alone. */
export function WeekStrip({ days, label }: WeekStripProps) {
  return (
    <ul aria-label={label} className="m-0 my-3 flex list-none justify-between gap-1 p-0">
      {days.map((day) => {
        const content: ReactNode = (
          <>
            <span className={day.played ? 'underline' : ''}>{day.label}</span>
            <b aria-hidden="true" className="block">
              {day.played ? '♪' : '·'}
            </b>
          </>
        );
        const tone = day.played ? 'bg-atlas-played font-bold text-atlas-ink' : '';
        const today = day.today ? 'outline-2 -outline-offset-2 outline-current' : '';
        return (
          <li key={day.key} data-played={day.played ? 'true' : 'false'} aria-label={day.name} aria-current={day.today ? 'date' : undefined} className="flex-1">
            {day.action ? (
              <button
                type="button"
                aria-label={day.action.name}
                onClick={day.action.onClick}
                className={`${CELL} ${tone} ${today} min-h-[47px] border-0 ${day.played ? 'bg-atlas-played text-atlas-ink' : 'bg-transparent text-inherit'}`}
              >
                {content}
              </button>
            ) : (
              <div className={`${CELL} ${tone} ${today}`}>{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
