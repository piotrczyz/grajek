/** Polish texts of the live tempo shown to the player. Nothing is graded: both tempos are only named. */
import { MIC_MESSAGES } from '../played-minutes/index.ts';
import type { BackingOutput, TempoStatus } from './types.ts';

export const TITLE = 'Twoje tempo';
export const OUTPUT_LABEL = 'Skąd słychać podkład?';
export const OUTPUT_NAMES: Record<BackingOutput, string> = {
  speaker: 'Głośnik',
  headphones: 'Słuchawki',
  off: 'Bez podkładu',
};

export const SPEAKER_NOTE = 'Z głośnika słyszę podkład zamiast Ciebie.';
export const NEEDS_HEADPHONES = 'Załóż słuchawki, a pokażę Twoje tempo.';
export const NEEDS_HEADPHONES_OR_OFF = 'Załóż słuchawki albo wyłącz podkład, a pokażę Twoje tempo.';
export const GROUP_NOTE = 'Słyszę całą grupę, więc wszyscy wybierzcie to samo: słuchawki albo „Bez podkładu”.';
export const OPENING = 'Włączam mikrofon…';
export const LISTENING = 'Graj, a złapię tempo.';
export const FAILED = 'Nie udało się włączyć rozpoznawania tempa na tym telefonie.';

export const bpmLabel = (bpm: number) => `${bpm} BPM`;
export const targetLabel = (bpm: number) => `Ustawione: ${bpm} BPM`;

/** What to say while there is no tempo to show. */
export function statusMessage(status: TempoStatus): string {
  if (status === 'opening') return OPENING;
  if (status === 'listening') return LISTENING;
  if (status === 'other') return FAILED;
  return MIC_MESSAGES[status];
}
