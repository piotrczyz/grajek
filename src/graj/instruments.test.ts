import { describe, expect, it } from 'vitest';
import { INSTRUMENT_PRESETS } from '../profile/instruments.ts';
import { OTHER_LABEL, orderInstruments } from './instruments.ts';

describe('orderInstruments', () => {
  it('lists the presets then "Inny instrument" without a profile', () => {
    const labels = orderInstruments([]).map((choice) => choice.label);
    expect(labels).toEqual([...INSTRUMENT_PRESETS.map((p) => p.label), OTHER_LABEL]);
  });

  it('puts the profile instruments first, once each, and the rest after', () => {
    const choices = orderInstruments(['Skrzypce', 'Akordeon', 'Skrzypce']);
    expect(choices.slice(0, 2).map((c) => c.label)).toEqual(['Skrzypce', 'Akordeon']);
    expect(choices.filter((c) => c.label === 'Skrzypce')).toHaveLength(1);
    expect(choices[choices.length - 1]).toMatchObject({ label: OTHER_LABEL, name: 'Inny' });
    expect(choices).toHaveLength(INSTRUMENT_PRESETS.length + 1 + 1);
  });

  it('keeps the preset icon and gives a custom instrument the generic one', () => {
    const [violin, accordion] = orderInstruments(['Skrzypce', 'Akordeon']);
    expect(violin.icon).toBe('🎻');
    expect(accordion.icon).toBe('🎵');
  });
});
