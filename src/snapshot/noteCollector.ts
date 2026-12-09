// Streaming note collector for the post-session snapshot.
//
// Takes the F-01 listener's frames together with the heard verdict. Heard
// frames go to the spike's `segment` (its own clarity bar rejects the
// "steadily loud" frames of chords and backing); not-heard frames enter the
// buffer unvoiced so the segmenter sees dropouts. The buffer is folded into
// aggregates at the end of a phrase (a long run of not-heard frames) or when
// it spans MAX_BUFFER_MS, so memory stays bounded like F-01's counter.
import { segment, type NoteEvent, type PitchFrame, type SegmentOptions } from '../spike-nuty/logic/segment.ts';
import type { HeardFrame } from '../played-minutes/heard.ts';
import {
  FLUSH_GAP_MS,
  MAX_BUFFER_MS,
  MAX_PITCH_SPREAD_CENTS,
  OCTAVE_SUSPECT_EVENT_SHARE,
} from './recognition.ts';

export interface NoteSummary {
  /** Kept note events (unstable ones are counted in `unstableEvents` only). */
  eventCount: number;
  /** Flushes that yielded at least one kept event. */
  phraseCount: number;
  /** Sum of kept event durations, ms. */
  notedMs: number;
  /** Time per pitch class at sounding pitch, C = 0 (12 numbers). */
  pitchClassMs: number[];
  lowMidi: number | null;
  highMidi: number | null;
  /** Kept events with many octave-away frames. */
  octaveSuspectEvents: number;
  /** Octave-away frames inside kept events. */
  octaveSuspectFrames: number;
  /** Voiced frames inside kept events. */
  keptFrames: number;
  /** Events dropped because their pitch wobbled too much. */
  unstableEvents: number;
}

export interface NoteCollectorOptions {
  flushGapMs?: number;
  maxBufferMs?: number;
  segment?: Partial<SegmentOptions>;
}

export interface NoteCollector {
  push(frame: HeardFrame, heard: boolean): void;
  /** Folds the rest of the buffer and returns the summary; safe to call again. */
  finish(): NoteSummary;
}

function emptySummary(): NoteSummary {
  return {
    eventCount: 0,
    phraseCount: 0,
    notedMs: 0,
    pitchClassMs: new Array<number>(12).fill(0),
    lowMidi: null,
    highMidi: null,
    octaveSuspectEvents: 0,
    octaveSuspectFrames: 0,
    keptFrames: 0,
    unstableEvents: 0,
  };
}

export function createNoteCollector(options: NoteCollectorOptions = {}): NoteCollector {
  const flushGapMs = options.flushGapMs ?? FLUSH_GAP_MS;
  const maxBufferMs = options.maxBufferMs ?? MAX_BUFFER_MS;
  const summary = emptySummary();
  let buffer: PitchFrame[] = [];
  let silentSince: number | null = null;
  let finished = false;

  const fold = (events: NoteEvent[]) => {
    let kept = 0;
    for (const event of events) {
      if ((event.pitchSpreadCents ?? 0) > MAX_PITCH_SPREAD_CENTS) {
        summary.unstableEvents += 1;
        continue;
      }
      kept += 1;
      summary.eventCount += 1;
      summary.notedMs += event.durationMs;
      summary.pitchClassMs[((event.midi % 12) + 12) % 12] += event.durationMs;
      summary.lowMidi = summary.lowMidi === null ? event.midi : Math.min(summary.lowMidi, event.midi);
      summary.highMidi = summary.highMidi === null ? event.midi : Math.max(summary.highMidi, event.midi);
      summary.keptFrames += event.frames;
      summary.octaveSuspectFrames += event.suspectOctave;
      if (event.frames > 0 && event.suspectOctave / event.frames > OCTAVE_SUSPECT_EVENT_SHARE) {
        summary.octaveSuspectEvents += 1;
      }
    }
    if (kept > 0) summary.phraseCount += 1;
  };

  const flush = () => {
    if (buffer.length === 0) return;
    const frames = buffer;
    buffer = [];
    fold(segment(frames, options.segment));
  };

  return {
    push(frame, heard) {
      if (finished) return;
      if (heard) {
        silentSince = null;
      } else if (silentSince === null) {
        silentSince = frame.timeMs;
      }
      // Nothing is buffered before the first heard frame of a phrase.
      if (!heard && buffer.length === 0) return;
      buffer.push(heard ? frame : { ...frame, hz: null });
      if (!heard && silentSince !== null && frame.timeMs - silentSince >= flushGapMs) {
        flush();
      } else if (frame.timeMs - buffer[0].timeMs >= maxBufferMs) {
        flush();
      }
    },
    finish() {
      if (!finished) {
        flush();
        finished = true;
      }
      return { ...summary, pitchClassMs: [...summary.pitchClassMs] };
    },
  };
}
