/** Order and content of the instrument buttons on the Graj screen. */
import { INSTRUMENT_PRESETS, instrumentIcon } from '../profile/instruments.ts';

export interface InstrumentChoice {
  /** The name stored on the session. "Inny instrument" stores `OTHER_NAME`: no typing before the tap (it must start the sound). */
  name: string;
  label: string;
  icon: string;
}

export const OTHER_LABEL = 'Inny instrument';
/** Stored when the player picks "Inny instrument" and gives no name. */
export const OTHER_NAME = 'Inny';

/**
 * The profile's instruments first (in their order, a name that is not a preset
 * keeps the "other" icon), then the remaining presets, then "Inny instrument".
 */
export function orderInstruments(profileInstruments: readonly string[]): InstrumentChoice[] {
  const seen = new Set<string>();
  const choices: InstrumentChoice[] = [];
  for (const name of profileInstruments) {
    if (seen.has(name)) continue;
    seen.add(name);
    choices.push({ name, label: name, icon: instrumentIcon(name) });
  }
  for (const preset of INSTRUMENT_PRESETS) {
    if (seen.has(preset.label)) continue;
    choices.push({ name: preset.label, label: preset.label, icon: preset.icon });
  }
  choices.push({ name: OTHER_NAME, label: OTHER_LABEL, icon: instrumentIcon(OTHER_NAME) });
  return choices;
}
