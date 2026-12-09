import { Button, ChoiceGrid, Field, Lead, Notice, ScreenHeader, TextInput } from '../atlas/index.ts';
import { GREETING, RETRY_MESSAGE } from './copy.ts';
import { INSTRUMENT_PRESETS, OTHER_INSTRUMENT_ICON } from './instruments.ts';

interface CreateProfileAtlasProps {
  nameId: string;
  otherId: string;
  groupLabelId: string;
  name: string;
  onName: (value: string) => void;
  maxLength: number;
  /** The chosen preset label, "Inny", or null. */
  choice: string | null;
  otherLabel: string;
  onChoice: (label: string) => void;
  other: string;
  onOther: (value: string) => void;
  failed: boolean;
  disabled: boolean;
  submitLabel: string;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}

/** Atlas `profile`: the create-profile form. Stateless; the form state lives in `CreateProfileScreen`. */
export function CreateProfileAtlas(props: CreateProfileAtlasProps) {
  const items = [...INSTRUMENT_PRESETS, { label: props.otherLabel, icon: OTHER_INSTRUMENT_ICON }].map((preset) => ({
    id: preset.label,
    label: preset.label,
    icon: preset.icon,
  }));
  return (
    <section aria-labelledby={props.groupLabelId}>
      <ScreenHeader id={props.groupLabelId} title="Na czym grasz?" />
      <Lead>{GREETING}</Lead>
      <form onSubmit={props.onSubmit}>
        <Field label="Jak masz na imię? Może być pseudonim." htmlFor={props.nameId}>
          <TextInput
            id={props.nameId}
            value={props.name}
            onChange={(event) => props.onName(event.target.value)}
            maxLength={props.maxLength}
            autoComplete="off"
          />
        </Field>
        <ChoiceGrid label="Na czym grasz?" items={items} value={props.choice} onChange={props.onChoice} />
        {props.choice === props.otherLabel ? (
          <Field label="Jaki to instrument?" htmlFor={props.otherId}>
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
        <Button type="submit" disabled={props.disabled}>
          {props.submitLabel}
        </Button>
      </form>
    </section>
  );
}
