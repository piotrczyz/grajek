import type { ReactNode } from 'react';
import { ChoiceGrid } from './ChoiceGrid.tsx';
import { Lead } from './Lead.tsx';
import { ScreenHeader } from './ScreenHeader.tsx';

export interface InstrumentPickerChoice {
  label: string;
  icon?: string;
}

interface InstrumentPickerProps {
  titleId: string;
  title: string;
  lead: string;
  choices: readonly InstrumentPickerChoice[];
  onChoose: (label: string) => void;
  /** Rendered after the grid, e.g. a back button. */
  children?: ReactNode;
}

/** The atlas instrument step: title, lead and a one-tap grid of instruments (id = label). */
export function InstrumentPicker({ titleId, title, lead, choices, onChoose, children }: InstrumentPickerProps) {
  return (
    <>
      <ScreenHeader id={titleId} title={title} />
      <Lead>{lead}</Lead>
      <ChoiceGrid items={choices.map((choice) => ({ id: choice.label, label: choice.label, icon: choice.icon }))} onPick={onChoose} />
      {children}
    </>
  );
}
