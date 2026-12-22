// Turns a stream of frames into played milliseconds.
//
// An onset needs `onsetMs` of continuous heard frames; the time inside a run
// counts, including the stretch that confirmed it. Silent gaps up to
// `bridgeMs` inside playing (rests, breaths) are counted once playing resumes;
// a longer gap ends the run and is not counted. No frames are stored: only
// running totals, so a long session uses constant memory.
import {
  COUNTER_OPTIONS,
  HEARD_OPTIONS,
  createHeardGate,
  type CounterOptions,
  type HeardFrame,
  type HeardGate,
  type HeardOptions,
} from './heard.ts';

export interface CounterState {
  heard: boolean;
  playing: boolean;
}

export interface PlayedCounter {
  push(frame: HeardFrame): CounterState;
  /** Takes the next frame as the room again; the time counted so far stays. */
  relearnRoom(): void;
  playedMs(): number;
  elapsedMs(): number;
}

export interface PlayedCounterOptions extends Partial<CounterOptions> {
  heard?: Partial<HeardOptions>;
  /** Inject a gate (tests). */
  gate?: HeardGate;
}

export function createPlayedCounter(options: PlayedCounterOptions = {}): PlayedCounter {
  const { onsetMs, bridgeMs } = { ...COUNTER_OPTIONS, ...options };
  const gate = options.gate ?? createHeardGate({ ...HEARD_OPTIONS, ...options.heard });

  let firstTime: number | null = null;
  let lastTime = 0;
  let played = 0;
  let playing = false;
  // Start of the current unconfirmed heard run, or null.
  let candidateStart: number | null = null;
  let lastHeard = 0;

  return {
    push(frame) {
      if (firstTime === null) firstTime = frame.timeMs;
      lastTime = frame.timeMs;
      const heard = gate.push(frame);
      const t = frame.timeMs;

      if (playing) {
        if (heard) {
          if (t - lastHeard > bridgeMs) {
            // Frames were missing for longer than a bridged rest: new run.
            playing = false;
            candidateStart = t;
            lastHeard = t;
          } else {
            played += t - lastHeard;
            lastHeard = t;
          }
        } else if (t - lastHeard > bridgeMs) {
          playing = false;
        }
      } else if (heard) {
        if (candidateStart === null) candidateStart = t;
        lastHeard = t;
        if (t - candidateStart >= onsetMs) {
          played += t - candidateStart;
          playing = true;
          candidateStart = null;
        }
      } else {
        candidateStart = null;
      }
      return { heard, playing };
    },
    relearnRoom: () => gate.relearnRoom(),
    playedMs: () => played,
    elapsedMs: () => (firstTime === null ? 0 : lastTime - firstTime),
  };
}
