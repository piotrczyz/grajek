import { ActionList, Button, ChoiceGrid, Field, Notice, TextInput } from '../atlas/index.ts';
import { ADD_CANCEL_BUTTON, ADD_CONFIRM_BUTTON, ADD_GROUP_LABEL, OTHER_INSTRUMENT_LABEL, RETRY_MESSAGE } from './copy.ts';

interface AddInstrumentAtlasProps {
  otherId: string;
  items: readonly { id: string; label: string; icon: string }[];
  choice: string | null;
  onChoice: (label: string) => void;
  otherChosen: boolean;
  other: string;
  onOther: (value: string) => void;
  maxLength: number;
  failed: boolean;
  disabled: boolean;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}

/** Atlas look of the add-instrument form. Stateless; the choice lives in `AddInstrumentForm`. */
export function AddInstrumentAtlas(props: AddInstrumentAtlasProps) {
  return (
    <form onSubmit={props.onSubmit}>
      <ChoiceGrid label={ADD_GROUP_LABEL} items={props.items} value={props.choice} onChange={props.onChoice} />
      {props.otherChosen ? (
        <Field label={OTHER_INSTRUMENT_LABEL} htmlFor={props.otherId}>
          <TextInput
            id={props.otherId}
            value={props.other}
            onChange={(event) => props.onOther(event.target.value)}
            maxLength={props.maxLength}
            autoComplete="off"
            autoFocus
          />
        </Field>
      ) : null}
      <Notice role="alert" tone="warn">
        {props.failed ? RETRY_MESSAGE : null}
      </Notice>
      <ActionList>
        <Button type="submit" disabled={props.disabled}>
          {ADD_CONFIRM_BUTTON}
        </Button>
        <Button variant="outline" onClick={props.onCancel}>
          {ADD_CANCEL_BUTTON}
        </Button>
      </ActionList>
    </form>
  );
}
