import type { InstrumentChoice } from '../../graj/instruments.ts';
import { Button, ChoiceGrid, Lead, ScreenHeader } from '../../atlas/index.ts';
import { BACK, CHOOSE_INSTRUMENT, TITLE } from '../copy.ts';

interface InstrumentPickProps {
  instruments: readonly InstrumentChoice[];
  onPick: (choice: InstrumentChoice) => void;
  onBack: () => void;
}

/** The first step of Dograj się: which instrument the player records. */
export function InstrumentPick({ instruments, onPick, onBack }: InstrumentPickProps) {
  return (
    <section aria-labelledby="dograj-title">
      <ScreenHeader id="dograj-title" title={TITLE} />
      <Lead>{CHOOSE_INSTRUMENT}</Lead>
      <ChoiceGrid
        items={instruments.map((choice) => ({ id: choice.label, label: choice.label, icon: choice.icon }))}
        onPick={(id) => {
          const choice = instruments.find((item) => item.label === id);
          if (choice) onPick(choice);
        }}
      />
      <Button variant="outline" onClick={onBack}>
        {BACK}
      </Button>
    </section>
  );
}
