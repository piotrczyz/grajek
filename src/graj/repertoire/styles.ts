/**
 * The backing styles. To add or replace one, edit only this list: every
 * pattern has one slot per eighth-note step of a 4/4 bar (8 slots), `null` is
 * silence. Keep the level discipline: the pad is always sounding and the other
 * voices together stay well under the pad's velocity (the level test in
 * `music/level.test.ts` fails when the loudest step is more than twice the
 * quietest), because the microphone counter hears the speaker too.
 */
import type { BassHit, Hit, Style } from './types.ts';

const _ = null;
const bass = (tone: BassHit['tone'], beats: number, velocity = 0.18): BassHit => ({ tone, beats, velocity });
const hit = (velocity: number, beats = 0.5): Hit => ({ velocity, beats });

export const STYLES: readonly Style[] = [
  {
    id: 'ballada',
    label: 'Spokojnie',
    defaultBpm: 80,
    pad: { velocity: 0.5 },
    bass: [bass('root', 2), _, _, _, bass('fifth', 2), _, _, _],
    comp: [_, _, hit(0.1), _, _, _, hit(0.1), _],
    kick: [_, _, _, _, _, _, _, _],
    hat: [_, _, _, _, _, _, _, _],
  },
  {
    id: 'pop',
    label: 'Pop',
    defaultBpm: 100,
    pad: { velocity: 0.5 },
    bass: [bass('root', 1), _, bass('root', 0.5), _, bass('fifth', 1), _, bass('root', 0.5), _],
    comp: [_, _, hit(0.09), _, _, _, hit(0.09), hit(0.07)],
    kick: [hit(0.14), _, _, _, hit(0.14), _, _, _],
    hat: [_, hit(0.05), _, hit(0.05), _, hit(0.05), _, hit(0.05)],
  },
  {
    id: 'ska',
    label: 'Skocznie',
    defaultBpm: 110,
    pad: { velocity: 0.5 },
    bass: [bass('root', 0.5), _, bass('fifth', 0.5), _, bass('root', 0.5), _, bass('fifth', 0.5), _],
    comp: [_, hit(0.1), _, hit(0.1), _, hit(0.1), _, hit(0.1)],
    kick: [hit(0.12), _, _, _, hit(0.12), _, _, _],
    hat: [_, _, _, _, _, _, _, _],
  },
];

export const DEFAULT_STYLE_ID = 'pop';
