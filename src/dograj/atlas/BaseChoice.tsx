import { Art, ChoiceGroup, Waveform } from '../../atlas/index.ts';
import { BASE_ART, BASE_BACKING, BASE_CHOICE, BASE_TRACK } from '../copy.ts';
import type { TakeBase } from '../take.ts';

interface BaseChoiceProps {
  value: TakeBase['kind'];
  onChange: (kind: TakeBase['kind']) => void;
}

/** Whether the player records to the backing or to a loaded recording. */
export function BaseChoice({ value, onChange }: BaseChoiceProps) {
  return (
    <>
      <Art value={BASE_ART}>
        <Waveform />
      </Art>
      <ChoiceGroup
        label={BASE_CHOICE}
        options={[
          { value: 'backing', label: BASE_BACKING },
          { value: 'track', label: BASE_TRACK },
        ]}
        value={value}
        onChange={(kind) => onChange(kind === 'track' ? 'track' : 'backing')}
      />
    </>
  );
}
