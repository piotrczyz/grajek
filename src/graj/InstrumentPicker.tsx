import type { ReactNode } from 'react';
import { ChoiceGrid, Lead, ScreenHeader } from '../atlas/index.ts';
import type { InstrumentChoice } from './instruments.ts';

interface InstrumentPickerProps {
  titleId: string;
  title: string;
  lead: string;
  choices: readonly InstrumentChoice[];
  onChoose: (choice: InstrumentChoice) => void;
  /** Extra content after the choices, e.g. a back action. */
  children?: ReactNode;
}

/** The atlas instrument step shared by Graj and the melody check: one tap on an instrument chooses it. */
export function InstrumentPicker({ titleId, title, lead, choices, onChoose, children }: InstrumentPickerProps) {
  return (
    <>
      <ScreenHeader id={titleId} title={title} />
      <Lead>{lead}</Lead>
      <ChoiceGrid
        items={choices.map((choice) => ({ id: choice.label, label: choice.label, icon: choice.icon }))}
        onPick={(id) => {
          const choice = choices.find((candidate) => candidate.label === id);
          if (choice) onChoose(choice);
        }}
      />
      {children}
    </>
  );
}
