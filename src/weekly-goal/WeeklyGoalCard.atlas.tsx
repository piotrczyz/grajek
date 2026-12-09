import { ActionList, Art, Button, ChoiceGroup, Lead, Notice, Panel, ScreenHeader, type ChoiceOption } from '../atlas/index.ts';
import {
  CANCEL,
  CHANGE,
  GOAL_LABEL,
  GOAL_QUESTION,
  RAISE_ACCEPT,
  raiseDecline,
  raiseOffer,
  REACHED,
  reachedDays,
  RETRY_MESSAGE,
  SAVE_GOAL,
  SET_GOAL,
  SPARE_DAY_NOTE,
} from './copy.ts';

interface GoalProgressAtlasProps {
  musicDayCount: number;
  daysPerWeek: number;
  reached: boolean;
  /** "3 z 4 dni", already worded. */
  progress: string;
  onChange: () => void;
  /** The gentle offer to try one more day; absent when there is none. */
  offer?: { onAccept: () => void; onDecline: () => void };
}

/** Atlas `goal` (progress state): the week's progress, the way to change it and the raise offer. */
export function GoalProgressAtlas({ musicDayCount, daysPerWeek, reached, progress, onChange, offer }: GoalProgressAtlasProps) {
  return (
    <section aria-label={GOAL_LABEL}>
      <Art role="status" kicker={GOAL_LABEL} value={reached ? REACHED : progress}>
        {reached ? reachedDays(musicDayCount) : null}
      </Art>
      <Button variant="outline" onClick={onChange}>
        {CHANGE}
      </Button>
      {offer ? (
        <Panel tone="plain">
          <Lead>{raiseOffer(daysPerWeek + 1)}</Lead>
          <ActionList>
            <Button variant="outline" onClick={offer.onAccept}>
              {RAISE_ACCEPT}
            </Button>
            <Button variant="outline" onClick={offer.onDecline}>
              {raiseDecline(daysPerWeek)}
            </Button>
          </ActionList>
        </Panel>
      ) : null}
    </section>
  );
}

interface GoalChooserAtlasProps {
  headingId: string;
  options: readonly ChoiceOption[];
  selected: number;
  onSelect: (days: number) => void;
  failed: boolean;
  saving: boolean;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onCancel?: () => void;
}

/** Atlas `goal` (choose state). Stateless; the choice lives in `GoalChooser`. */
export function GoalChooserAtlas({ headingId, options, selected, onSelect, failed, saving, onSubmit, onCancel }: GoalChooserAtlasProps) {
  return (
    <form onSubmit={onSubmit} aria-labelledby={headingId}>
      <ScreenHeader id={headingId} level={2} kicker="" title={SET_GOAL} />
      <ChoiceGroup label={GOAL_QUESTION} options={options} value={String(selected)} onChange={(value) => onSelect(Number(value))} columns={3} />
      <Lead>{SPARE_DAY_NOTE}</Lead>
      <Notice role="alert" tone="warn">
        {failed ? RETRY_MESSAGE : null}
      </Notice>
      <ActionList>
        <Button type="submit" disabled={saving}>
          {SAVE_GOAL}
        </Button>
        {onCancel ? (
          <Button variant="outline" onClick={onCancel}>
            {CANCEL}
          </Button>
        ) : null}
      </ActionList>
    </form>
  );
}
