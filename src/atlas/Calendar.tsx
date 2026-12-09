export interface CalendarDay {
  key: string;
  label: string;
  played: boolean;
  /** Spoken name of the day (aria-label of the `<li>`). */
  name?: string;
  today?: boolean;
}

interface CalendarProps {
  weekdays: readonly string[];
  /** Empty cells before the first day (0 = it falls on the first weekday). */
  offset: number;
  days: readonly CalendarDay[];
  label: string;
}

/** A month grid; played days are bold, underlined and tinted (`data-played`). */
export function Calendar({ weekdays, offset, days, label }: CalendarProps) {
  return (
    <div className="my-3">
      <div aria-hidden="true" className="grid grid-cols-7 gap-1 text-center">
        {weekdays.map((weekday) => (
          <b key={weekday}>{weekday}</b>
        ))}
      </div>
      <ul aria-label={label} className="m-0 grid list-none grid-cols-7 gap-1 p-0 text-center">
        {Array.from({ length: offset }, (_, i) => (
          <li key={`gap-${i}`} aria-hidden="true" />
        ))}
        {days.map((day) => (
          <li
            key={day.key}
            data-played={day.played ? 'true' : 'false'}
            aria-label={day.name}
            aria-current={day.today ? 'date' : undefined}
            className={`rounded-[5px] px-px py-[7px] ${day.played ? 'bg-atlas-played font-bold text-atlas-ink underline' : ''}`}
          >
            {day.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
