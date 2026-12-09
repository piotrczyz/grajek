import {
  ActionList,
  Button,
  Field,
  Lead,
  Notice,
  TextInput,
  ToggleGroup,
  type ToggleOption,
} from '../atlas/index.ts';
import { CANCEL, CHANGE, OTHER_DAYS, PLACE_LABEL, RETRY_MESSAGE, SAVE, SET_PRACTICE_TIME, TIME_LABEL } from './copy.ts';

/** Atlas `practiceTime` (display state): no time set yet, or today's slot. */
export function PracticeTimeDisplayAtlas({ todayLine, onEdit }: { todayLine: string | null; onEdit: () => void }) {
  return (
    <section>
      {todayLine === null ? (
        <Button onClick={onEdit}>{SET_PRACTICE_TIME}</Button>
      ) : (
        <>
          <Lead>{todayLine}</Lead>
          <Button variant="outline" onClick={onEdit}>
            {CHANGE}
          </Button>
        </>
      )}
    </section>
  );
}

interface PracticeTimeEditorAtlasProps {
  timeId: string;
  placeId: string;
  time: string;
  place: string;
  maxPlaceLength: number;
  onTime: (value: string) => void;
  onPlace: (value: string) => void;
  dayOptions: readonly ToggleOption[];
  selectedDays: ReadonlySet<string>;
  onToggleDay: (day: string) => void;
  /** The per-day fields of the selected days, rendered by the container. */
  overrides: React.ReactNode;
  failed: boolean;
  disabled: boolean;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}

/** Atlas `practiceTime` (edit state). Stateless; the draft lives in `PracticeTimeEditor`. */
export function PracticeTimeEditorAtlas(props: PracticeTimeEditorAtlasProps) {
  return (
    <form onSubmit={props.onSubmit}>
      <Field label={TIME_LABEL} htmlFor={props.timeId}>
        <TextInput id={props.timeId} type="time" value={props.time} onChange={(event) => props.onTime(event.target.value)} />
      </Field>
      <Field label={PLACE_LABEL} htmlFor={props.placeId}>
        <TextInput
          id={props.placeId}
          value={props.place}
          onChange={(event) => props.onPlace(event.target.value)}
          maxLength={props.maxPlaceLength}
          autoComplete="off"
        />
      </Field>
      <ToggleGroup label={OTHER_DAYS} options={props.dayOptions} selected={props.selectedDays} onToggle={props.onToggleDay} />
      {props.overrides}
      <Notice role="alert" tone="warn">
        {props.failed ? RETRY_MESSAGE : null}
      </Notice>
      <ActionList>
        <Button type="submit" disabled={props.disabled}>
          {SAVE}
        </Button>
        <Button variant="outline" onClick={props.onCancel}>
          {CANCEL}
        </Button>
      </ActionList>
    </form>
  );
}

interface DayOverrideAtlasProps {
  legend: string;
  timeId: string;
  placeId: string;
  timeLabel: string;
  placeLabel: string;
  time: string;
  place: string;
  maxPlaceLength: number;
  onTime: (value: string) => void;
  onPlace: (value: string) => void;
}

/** The time and place of one selected weekday. */
export function DayOverrideAtlas(props: DayOverrideAtlasProps) {
  return (
    <fieldset>
      <legend>{props.legend}</legend>
      <Field label={props.timeLabel} htmlFor={props.timeId}>
        <TextInput id={props.timeId} type="time" value={props.time} onChange={(event) => props.onTime(event.target.value)} />
      </Field>
      <Field label={props.placeLabel} htmlFor={props.placeId}>
        <TextInput
          id={props.placeId}
          value={props.place}
          onChange={(event) => props.onPlace(event.target.value)}
          maxLength={props.maxPlaceLength}
          autoComplete="off"
        />
      </Field>
    </fieldset>
  );
}
