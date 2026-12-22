// "Is an instrument heard in this frame?" for any instrument, chords included.
//
// Separate from the spike's note gate (`src/spike-nuty/logic/segment.ts`),
// which wants a single clear pitch (clarity >= 0.9) and would undercount
// piano and guitar chords. This gate accepts a frame when it is loud enough
// above the room and either pitched (clarity) or steadily loud for a short
// window (a chord has low pitch clarity but a stable level). Speech varies
// too much in level to pass the steady test; unpitched noise is below the
// level floor or fluctuates.
//
// Every tunable constant lives in this file so T1/T2 can retune them. They are
// guesses until real recordings exist (context/discovery/tests/).

export interface HeardFrame {
  timeMs: number;
  hz: number | null;
  clarity: number;
  levelDb: number;
}

export interface HeardOptions {
  /** A frame quieter than this is never heard, dB. */
  minLevelDb: number;
  /** A frame must be this far above the ambient floor to be heard, dB. */
  floorMarginDb: number;
  /** Detector clarity at or above which a loud frame counts as pitched. */
  clarity: number;
  /** How long the level must stay steady and loud to count unpitched, ms. */
  steadyWindowMs: number;
  /** Largest level swing inside the steady window, dB. */
  steadySwingDb: number;
  /** Extra margin above floorMarginDb the steady test asks for, dB. */
  steadyExtraMarginDb: number;
  /** How fast the ambient floor may rise while nothing is heard, dB per second. */
  floorRiseDbPerSec: number;
}

export const HEARD_OPTIONS: Readonly<HeardOptions> = {
  minLevelDb: -50,
  floorMarginDb: 12,
  clarity: 0.5,
  steadyWindowMs: 300,
  steadySwingDb: 6,
  steadyExtraMarginDb: 6,
  floorRiseDbPerSec: 3,
};

export interface CounterOptions {
  /** Heard time needed before playing counts as started, ms. */
  onsetMs: number;
  /** Silent gap inside playing that is still counted (rests, breaths), ms. */
  bridgeMs: number;
}

export const COUNTER_OPTIONS: Readonly<CounterOptions> = {
  onsetMs: 300,
  bridgeMs: 2000,
};

const SILENCE_DB = -100;

export interface HeardGate {
  push(frame: HeardFrame): boolean;
  /** Takes the next frame as the room again (the backing came back on the speaker). */
  relearnRoom(): void;
  /** Current ambient floor estimate, dB (for diagnostics and tests). */
  floorDb(): number;
}

export function createHeardGate(options: Partial<HeardOptions> = {}): HeardGate {
  const o: HeardOptions = { ...HEARD_OPTIONS, ...options };
  // Minimum tracker: drops to a quieter level at once, rises slowly and only
  // while nothing is heard, so long steady playing never lifts the floor.
  // The first frame is taken as the room (the Start tap comes before playing),
  // then the floor falls to the quietest level seen. Starting from silence
  // instead would hear a steady loud room as playing forever, because the
  // floor only rises while nothing is heard. A player already sounding at the
  // very first frame is heard from the first dip below the floor margin.
  let floor = SILENCE_DB;
  let lastTime: number | null = null;
  const recent: { timeMs: number; levelDb: number }[] = [];

  return {
    push(frame) {
      if (lastTime === null) floor = frame.levelDb;
      const dt = lastTime === null ? 0 : Math.max(0, frame.timeMs - lastTime);
      lastTime = frame.timeMs;

      recent.push({ timeMs: frame.timeMs, levelDb: frame.levelDb });
      // Keep one frame older than the window so its span can be measured.
      const cutoff = frame.timeMs - o.steadyWindowMs;
      while (recent.length > 1 && recent[1].timeMs <= cutoff) recent.shift();

      const threshold = Math.max(o.minLevelDb, floor + o.floorMarginDb);
      const loud = frame.levelDb >= threshold;

      let heard = false;
      if (loud) {
        if (frame.clarity >= o.clarity) {
          heard = true;
        } else {
          const spans = frame.timeMs - recent[0].timeMs >= o.steadyWindowMs * 0.9;
          if (spans) {
            const steadyThreshold = Math.max(
              o.minLevelDb,
              floor + o.floorMarginDb + o.steadyExtraMarginDb,
            );
            let min = Infinity;
            let max = -Infinity;
            for (const r of recent) {
              if (r.levelDb < min) min = r.levelDb;
              if (r.levelDb > max) max = r.levelDb;
            }
            heard = min >= steadyThreshold && max - min <= o.steadySwingDb;
          }
        }
      }

      if (frame.levelDb < floor) {
        floor = frame.levelDb;
      } else if (!heard) {
        floor = Math.min(frame.levelDb, floor + (o.floorRiseDbPerSec * dt) / 1000);
      }
      return heard;
    },
    relearnRoom() {
      lastTime = null;
      recent.length = 0;
    },
    floorDb: () => floor,
  };
}
