import { describe, expect, it } from 'vitest';
import { DEFAULT_PIECE, STYLES } from '../repertoire/index.ts';
import { createSequencer, loudnessProxy, progressionSteps, soundingAt, stepEvents, type NoteEvent } from './sequencer.ts';

// The microphone counter hears the speaker. It copes with a backing that was
// already audible and stays within about 12 dB, so the output must never go
// silent and the loudest step may be at most twice (6 dB) the quietest.
describe('backing level discipline', () => {
  const total = progressionSteps(DEFAULT_PIECE);
  const warmUp = DEFAULT_PIECE.beatsPerBar * 2 * 2;

  for (const style of STYLES) {
    it(`${style.id}: no silent step and loudest/quietest <= 2 in all 12 keys`, () => {
      for (let key = 0; key <= 11; key += 1) {
        const config = { piece: DEFAULT_PIECE, style, key };
        const levels: number[] = [];
        for (let step = warmUp; step < warmUp + total; step += 1) {
          levels.push(loudnessProxy(soundingAt(config, step)));
        }
        const quietest = Math.min(...levels);
        expect(quietest).toBeGreaterThan(0);
        expect(Math.max(...levels) / quietest).toBeLessThanOrEqual(2);
      }
    });
  }

  // With the answer game on, the app's own phrase must not make the call bars
  // stand out from the answer bars: same bound, over whole call+answer cycles.
  for (const style of STYLES) {
    it(`${style.id} with the game on: no silent step and loudest/quietest <= 2 in all 12 keys`, () => {
      for (let key = 0; key <= 11; key += 1) {
        for (const seed of [0.1, 0.5, 0.9]) {
          const sequencer = createSequencer({ styleId: style.id, bpm: 100, key }, DEFAULT_PIECE, () => seed);
          sequencer.setGame(true);
          const results = Array.from({ length: total * 2 + warmUp }, () => sequencer.next());
          const levels: number[] = [];
          for (let i = warmUp; i < results.length; i += 1) {
            const sounding: NoteEvent[] = [];
            for (let from = Math.max(0, i - 16); from <= i; from += 1) {
              for (const event of results[from].events) {
                const startBeat = (from - i) / 2 + event.offsetBeats;
                if (startBeat <= 0 && startBeat + event.durationBeats > 0) sounding.push(event);
              }
            }
            levels.push(loudnessProxy(sounding));
          }
          const quietest = Math.min(...levels);
          expect(quietest).toBeGreaterThan(0);
          expect(Math.max(...levels) / quietest).toBeLessThanOrEqual(2);
        }
      }
    });
  }

  it('soundingAt includes a pad started on an earlier step', () => {
    const config = { piece: DEFAULT_PIECE, style: STYLES[0], key: 0 };
    const step = warmUp + 3;
    expect(stepEvents(config, step).some((event) => event.voice === 'pad')).toBe(false);
    expect(soundingAt(config, step).some((event) => event.voice === 'pad')).toBe(true);
  });
});
