import { Lead, ToggleGroup, type ToggleOption } from '../atlas/index.ts';
import { REMINDER_TEXT } from './copy.ts';

interface ReminderDaysAtlasProps {
  mode: 'all' | 'chosen';
  onMode: (mode: 'all' | 'chosen') => void;
  /** The weekdays offered when reminding on chosen days (full names), and which are on. */
  dayOptions: readonly ToggleOption[];
  selectedDays: ReadonlySet<string>;
  onToggleDay: (day: string) => void;
  noDays: boolean;
  noPracticeTime: boolean;
}

/** Atlas `notify` (days): "Codziennie" / "W wybrane dni" and the chosen weekdays. Stateless. */
export function ReminderDaysAtlas({ mode, onMode, dayOptions, selectedDays, onToggleDay, noDays, noPracticeTime }: ReminderDaysAtlasProps) {
  const modes: ToggleOption[] = [
    { value: 'all', label: REMINDER_TEXT.everyDay },
    { value: 'chosen', label: REMINDER_TEXT.chosenDays },
  ];
  return (
    <div>
      <ToggleGroup label={REMINDER_TEXT.question} options={modes} selected={new Set([mode])} onToggle={(value) => onMode(value as 'all' | 'chosen')} />
      {mode === 'chosen' ? (
        <ToggleGroup label={REMINDER_TEXT.daysGroup} options={dayOptions} selected={selectedDays} onToggle={onToggleDay} />
      ) : null}
      {noDays ? <Lead>{REMINDER_TEXT.noDays}</Lead> : null}
      {noPracticeTime ? <Lead>{REMINDER_TEXT.noPracticeTime}</Lead> : null}
    </div>
  );
}
