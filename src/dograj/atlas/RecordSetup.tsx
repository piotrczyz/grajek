import { BPM_STEP, keyName, MAX_BPM, MAX_KEY, MIN_BPM, MIN_KEY } from '../../graj/music/theory.ts';
import { FASTER, KEY_DOWN, KEY_UP, SLOWER, tempoLabel } from '../../graj/copy.ts';
import { STYLES } from '../../graj/repertoire/index.ts';
import { ChoiceGroup, Row, RowList, Stepper } from '../../atlas/index.ts';
import { BASE_BACKING, INSTRUMENT_ROW, KEY_LABEL, RECORD_TO_ROW, STYLE_LABEL, TEMPO_LABEL } from '../copy.ts';

export interface Setup {
  styleId: string;
  bpm: number;
  key: number;
}

interface RecordSetupProps {
  instrument: string;
  setup: Setup;
  onChange: (setup: Setup) => void;
}

const clampBpm = (bpm: number) => Math.min(MAX_BPM, Math.max(MIN_BPM, bpm));
const clampKey = (key: number) => Math.min(MAX_KEY, Math.max(MIN_KEY, key));

/** The backing the player records to: style, tempo and key. */
export function RecordSetup({ instrument, setup, onChange }: RecordSetupProps) {
  return (
    <>
      <RowList>
        <Row label={INSTRUMENT_ROW} value={instrument} />
        <Row label={RECORD_TO_ROW} value={BASE_BACKING} />
      </RowList>
      <ChoiceGroup
        label={STYLE_LABEL}
        columns={3}
        options={STYLES.map((style) => ({ value: style.id, label: style.label }))}
        value={setup.styleId}
        onChange={(styleId) => onChange({ ...setup, styleId })}
      />
      <Stepper
        label={TEMPO_LABEL}
        value={tempoLabel(setup.bpm)}
        downLabel={SLOWER}
        upLabel={FASTER}
        onDown={() => onChange({ ...setup, bpm: clampBpm(setup.bpm - BPM_STEP) })}
        onUp={() => onChange({ ...setup, bpm: clampBpm(setup.bpm + BPM_STEP) })}
        downDisabled={setup.bpm <= MIN_BPM}
        upDisabled={setup.bpm >= MAX_BPM}
      />
      <Stepper
        label={KEY_LABEL}
        value={keyName(setup.key)}
        downLabel={KEY_DOWN}
        upLabel={KEY_UP}
        onDown={() => onChange({ ...setup, key: clampKey(setup.key - 1) })}
        onUp={() => onChange({ ...setup, key: clampKey(setup.key + 1) })}
        downDisabled={setup.key <= MIN_KEY}
        upDisabled={setup.key >= MAX_KEY}
      />
    </>
  );
}
