import type { Ref } from 'react';
import { ActionList, Art, Button, ChoiceGroup, InstrumentPicker, Notice, Panel, Row, RowList, ScreenHeader } from '../atlas/index.ts';
import type { InstrumentChoice } from '../graj/instruments.ts';
import { Staff } from '../spike-nuty/Staff.tsx';
import type { AlignedBar } from '../spike-nuty/staffModel.ts';
import type { MicErrorKind } from '../spike-nuty/audio/mic.ts';
import * as copy from './copy.ts';
import { CHECK_MELODIES, type CheckDescription } from './melodyCheck.ts';

interface MelodyBeat {
  bar: number;
  beat: number;
  isCountIn: boolean;
}

interface MelodyAtlasProps {
  /** `null` while the instrument step is shown. */
  instrument: InstrumentChoice | null;
  choices: readonly InstrumentChoice[];
  onChoose: (choice: InstrumentChoice) => void;
  melodyId: string;
  melodyTitle: string;
  onMelody: (id: string) => void;
  phase: 'idle' | 'starting' | 'recording' | 'done' | 'error';
  bars: AlignedBar[];
  prepLeft: number | null;
  beat: MelodyBeat | null;
  micError: MicErrorKind | null;
  /** The description of a finished check; `null` before it. */
  description: CheckDescription | null;
  onStart: () => void;
  onStop: () => void;
  onChangeMelody: () => void;
  onBack: () => void;
  sectionRef: Ref<HTMLElement>;
}

function Cue({ prepLeft, beat }: { prepLeft: number | null; beat: MelodyBeat | null }) {
  if (prepLeft !== null && prepLeft > 0) {
    return <Art role="status" aria-live="polite" kicker={copy.GET_READY} value={String(prepLeft)} />;
  }
  if (beat === null || beat.isCountIn) {
    return <Art role="status" aria-live="polite" kicker={copy.COUNT_IN} value={beat === null ? ' ' : String(beat.beat)} />;
  }
  return <Art role="status" aria-live="polite" kicker={copy.barLabel(beat.bar)} value={copy.PLAY_NOW} />;
}

/** The atlas view of the melody check: instrument, melody and staff, count-in, playing and result. */
export function MelodyCheckAtlasView(props: MelodyAtlasProps) {
  const { instrument, choices, onChoose, melodyId, melodyTitle, onMelody, phase, bars, prepLeft, beat } = props;
  const { micError, description, onStart, onStop, onChangeMelody, onBack, sectionRef } = props;

  if (instrument === null) {
    return (
      <section aria-labelledby="melodia-title">
        <InstrumentPicker
          titleId="melodia-title"
          title={copy.TITLE}
          lead={copy.CHOOSE_INSTRUMENT}
          choices={choices}
          onChoose={(label) => {
            const choice = choices.find((candidate) => candidate.label === label);
            if (choice) onChoose(choice);
          }}
        />
        <ActionList>
          <Button variant="outline" onClick={onBack}>
            {copy.BACK}
          </Button>
        </ActionList>
      </section>
    );
  }

  const busy = phase === 'starting' || phase === 'recording';
  const showResult = phase === 'done' && description !== null;

  return (
    <section ref={sectionRef} aria-labelledby="melodia-title">
      <ScreenHeader id="melodia-title" title={copy.TITLE} />

      {busy || showResult ? (
        <RowList>
          <Row label={copy.MELODY_LABEL} value={melodyTitle} />
        </RowList>
      ) : (
        <ChoiceGroup
          label={copy.MELODY_LABEL}
          options={CHECK_MELODIES.map((m) => ({ value: m.id, label: m.title }))}
          value={melodyId}
          onChange={onMelody}
        />
      )}

      {phase === 'recording' && <Cue prepLeft={prepLeft} beat={beat} />}

      <Panel tone="light" as="section" aria-label={copy.STAFF_HEADING}>
        <Staff bars={bars} />
      </Panel>

      {phase === 'starting' && <Notice>{copy.STARTING}</Notice>}

      {phase === 'error' && micError !== null && (
        <>
          <Notice tone="warn" role="alert">
            {copy.MIC_ERRORS[micError]}
          </Notice>
          <Button onClick={onStart}>{copy.RETRY_BUTTON}</Button>
        </>
      )}

      {showResult && (
        <section aria-label={copy.RESULT_HEADING}>
          <ScreenHeader level={2} kicker="" title={copy.RESULT_HEADING} />
          {description.kind === 'not-recognized' ? (
            <>
              <Notice>{copy.NOT_RECOGNIZED}</Notice>
              <Notice>{copy.NOT_RECOGNIZED_TIP}</Notice>
            </>
          ) : (
            <>
              <Art value={description.summary} role="status" />
              {description.differing.length === 0 ? (
                <Notice>{copy.ALL_MATCH}</Notice>
              ) : (
                <>
                  <ScreenHeader level={2} kicker="" title={copy.DIFFERING_HEADING} />
                  <RowList>
                    {description.differing.map((note) => (
                      <Row key={note.nr} label={`Nuta ${note.nr} · ${note.name}`} value={note.what} />
                    ))}
                  </RowList>
                </>
              )}
              <RowList>
                {copy.LEGEND.map(([grade, text]) => {
                  const [colour, meaning] = text.split(': ');
                  return <Row key={grade} label={colour} value={meaning} />;
                })}
              </RowList>
            </>
          )}
        </section>
      )}

      <ActionList>
        {busy ? (
          <Button onClick={onStop}>{copy.STOP_BUTTON}</Button>
        ) : showResult ? (
          <>
            <Button onClick={onStart}>{copy.PLAY_AGAIN_BUTTON}</Button>
            <Button variant="outline" onClick={onChangeMelody}>
              {copy.CHANGE_MELODY_BUTTON}
            </Button>
          </>
        ) : (
          phase !== 'error' && <Button onClick={onStart}>{copy.START_BUTTON}</Button>
        )}
        <Button variant="outline" onClick={onBack}>
          {copy.BACK}
        </Button>
      </ActionList>
    </section>
  );
}
