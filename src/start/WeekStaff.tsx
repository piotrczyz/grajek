import { WEEKDAY_LABELS } from '../practice/week.ts';

interface WeekStaffProps {
  days: string[];
  musicDays: ReadonlySet<string>;
  today?: string;
}

/** A week of activity drawn as a staff. Note placement is decorative. */
export function WeekStaff({ days, musicDays, today }: WeekStaffProps) {
  return (
    <ul className="week-staff" aria-label="Dni w tygodniu">
      {days.map((day, index) => {
        const { short, full } = WEEKDAY_LABELS[index];
        const played = musicDays.has(day);
        const current = day === today;
        return (
          <li key={day}>
            <span className="sr-only">
              {full}{current ? ', dziś' : ''}{played ? ' – z graniem' : ' – bez grania'}
            </span>
            <span aria-hidden="true" className="week-staff-track">
              <i
                className={played ? 'week-staff-note' : current ? 'week-staff-today' : 'week-staff-rest'}
                style={{ top: played ? [33, 23, 16, 43, 29, 48, 23][index] : 34 }}
              />
            </span>
            <span aria-hidden="true" className={current ? 'font-bold' : undefined}>
              {current ? 'dziś' : short}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
