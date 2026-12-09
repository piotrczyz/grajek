import { ActionList, Button, Calendar, Disclosure, Lead, Notice, ScreenHeader, type CalendarDay } from '../atlas/index.ts';
import { MONTH_LIST_LABEL, MONTH_TOGGLE, RETRY_BUTTON, RETRY_MESSAGE } from './copy.ts';

interface MonthAtlasProps {
  open: boolean;
  onToggle: () => void;
  failed: boolean;
  onRetry: () => void;
  /** The month, once read. */
  month?: {
    title: string;
    counter: string;
    weekdays: readonly string[];
    offset: number;
    days: readonly CalendarDay[];
    lifetime: string;
  };
}

/** Atlas `month`: the toggle, then the calendar of the month and the lifetime line. Stateless. */
export function MonthAtlas({ open, onToggle, failed, onRetry, month }: MonthAtlasProps) {
  return (
    <section>
      <Disclosure summary={MONTH_TOGGLE} open={open} onToggle={onToggle}>
        {failed ? (
          <>
            <Notice role="alert" tone="warn">
              {RETRY_MESSAGE}
            </Notice>
            <ActionList>
              <Button onClick={onRetry}>{RETRY_BUTTON}</Button>
            </ActionList>
          </>
        ) : null}
        {month ? (
          <>
            <ScreenHeader level={2} kicker="" title={month.title} />
            <Calendar weekdays={month.weekdays} offset={month.offset} days={month.days} label={MONTH_LIST_LABEL} />
            <Lead>{month.counter}</Lead>
            <Lead>{month.lifetime}</Lead>
          </>
        ) : null}
      </Disclosure>
    </section>
  );
}
