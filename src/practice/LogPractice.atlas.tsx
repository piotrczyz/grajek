import { ActionList, Button, ChoiceGroup, Disclosure, Field, Notice, ScreenHeader, TextInput, type ChoiceOption } from '../atlas/index.ts';
import { CANCEL_BUTTON, DAY_LABEL, EMOJI_LABEL, INSTRUMENT_LABEL, MORE_TOGGLE, NOTE_LABEL, PANEL_HEADING, SAVE_BUTTON, SAVE_FAILED_MESSAGE } from './copy.ts';

interface LogPracticeAtlasProps {
  headingId: string;
  noteId: string;
  /** Only passed when the profile has several instruments. */
  instruments?: readonly ChoiceOption[];
  instrumentId: string;
  onInstrument: (id: string) => void;
  /** Oldest day first, today last; a chip beyond yesterday carries the full weekday as its accessible name. */
  dayOptions: readonly ChoiceOption[];
  day: string;
  onDay: (key: string) => void;
  durationOptions: readonly ChoiceOption[];
  duration: string;
  onDuration: (minutes: string) => void;
  expanded: boolean;
  onToggleMore: (open: boolean) => void;
  note: string;
  onNote: (value: string) => void;
  maxNoteLength: number;
  emojiOptions: readonly ChoiceOption[];
  emoji: string | null;
  onEmoji: (value: string) => void;
  failed: boolean;
  saving: boolean;
  onSave: () => void;
  onCancel: () => void;
}

/** Atlas `log`: the panel that records one practice session. Stateless; the form state lives in `LogPractice`. */
export function LogPracticeAtlas(props: LogPracticeAtlasProps) {
  return (
    <section aria-labelledby={props.headingId}>
      <ScreenHeader id={props.headingId} level={2} kicker="" title={PANEL_HEADING} />
      {props.instruments ? (
        <ChoiceGroup label={INSTRUMENT_LABEL} options={props.instruments} value={props.instrumentId} onChange={props.onInstrument} />
      ) : null}
      <ChoiceGroup label={DAY_LABEL} options={props.dayOptions} value={props.day} onChange={props.onDay} columns={4} />
      <ChoiceGroup label={PANEL_HEADING} labelHidden options={props.durationOptions} value={props.duration} onChange={props.onDuration} columns={4} />
      <Disclosure summary={MORE_TOGGLE} open={props.expanded} onToggle={props.onToggleMore}>
        <Field label={NOTE_LABEL} htmlFor={props.noteId}>
          <TextInput
            id={props.noteId}
            value={props.note}
            onChange={(event) => props.onNote(event.target.value)}
            maxLength={props.maxNoteLength}
            autoComplete="off"
          />
        </Field>
        <ChoiceGroup label={EMOJI_LABEL} options={props.emojiOptions} value={props.emoji} onChange={props.onEmoji} columns={4} />
      </Disclosure>
      <Notice role="alert" tone="warn">
        {props.failed ? SAVE_FAILED_MESSAGE : null}
      </Notice>
      <ActionList>
        <Button onClick={props.onSave} disabled={props.saving}>
          {SAVE_BUTTON}
        </Button>
        <Button variant="outline" onClick={props.onCancel}>
          {CANCEL_BUTTON}
        </Button>
      </ActionList>
    </section>
  );
}
