import { describe, expect, it } from 'vitest';
import type { HeardFrame } from '../played-minutes/heard.ts';
import { createNoteCollector, type NoteCollector } from './noteCollector.ts';

const STEP = 20;
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** Feeds `ms` of one heard pitched note; returns the next time. */
function tone(c: NoteCollector, from: number, midi: number, ms: number, clarity = 0.95): number {
  let t = from;
  for (; t < from + ms; t += STEP) c.push({ timeMs: t, hz: hz(midi), clarity, levelDb: -20 }, true);
  return t;
}

function silence(c: NoteCollector, from: number, ms: number): number {
  let t = from;
  for (; t < from + ms; t += STEP) c.push({ timeMs: t, hz: null, clarity: 0.1, levelDb: -80 }, false);
  return t;
}

describe('createNoteCollector', () => {
  it('turns heard pitched phrases into events, one phrase per flush', () => {
    const c = createNoteCollector();
    let t = 0;
    for (const midi of [60, 64, 67]) {
      t = tone(c, t, midi, 400);
      t = silence(c, t, 600);
    }
    const s = c.finish();
    expect(s.eventCount).toBe(3);
    expect(s.phraseCount).toBe(3);
    expect(s.notedMs).toBeGreaterThan(1000);
    expect(s.pitchClassMs[0]).toBeGreaterThan(300);
    expect(s.pitchClassMs[4]).toBeGreaterThan(300);
    expect(s.pitchClassMs[7]).toBeGreaterThan(300);
    expect(s.pitchClassMs[1]).toBe(0);
    expect(s.lowMidi).toBe(60);
    expect(s.highMidi).toBe(67);
    expect(s.unstableEvents).toBe(0);
  });

  it('keeps notes of one phrase together when the pause is shorter than the flush gap', () => {
    const c = createNoteCollector();
    let t = tone(c, 0, 60, 300);
    t = silence(c, t, 200);
    tone(c, t, 62, 300);
    const s = c.finish();
    expect(s.eventCount).toBe(2);
    expect(s.phraseCount).toBe(1);
  });

  it('never makes notes from backing-only frames', () => {
    const c = createNoteCollector();
    // Heard as "steadily loud" but unpitched or unclear (chords, backing bleed).
    for (let t = 0; t < 20_000; t += STEP) c.push({ timeMs: t, hz: hz(60), clarity: 0.5, levelDb: -25 }, true);
    for (let t = 20_000; t < 30_000; t += STEP) c.push({ timeMs: t, hz: null, clarity: 0.1, levelDb: -25 }, true);
    // Clear pitch but not heard (the gate rejected it).
    for (let t = 30_000; t < 40_000; t += STEP) c.push({ timeMs: t, hz: hz(60), clarity: 0.97, levelDb: -20 }, false);
    const s = c.finish();
    expect(s.eventCount).toBe(0);
    expect(s.phraseCount).toBe(0);
    expect(s.notedMs).toBe(0);
    expect(s.lowMidi).toBeNull();
    expect(s.highMidi).toBeNull();
  });

  it('folds the buffer at the maximum span, so a long steady note is still counted', () => {
    const c = createNoteCollector({ maxBufferMs: 30_000 });
    tone(c, 0, 69, 65_000);
    const s = c.finish();
    expect(s.phraseCount).toBe(3);
    expect(s.eventCount).toBe(3);
    expect(s.notedMs).toBeGreaterThan(64_000);
    expect(s.notedMs).toBeLessThanOrEqual(65_100);
  });

  it('does not buffer silence before the first heard frame', () => {
    const c = createNoteCollector({ maxBufferMs: 1000 });
    silence(c, 0, 5000);
    expect(c.finish().phraseCount).toBe(0);
  });

  it('drops a wobbling event as unstable and counts it only there', () => {
    const c = createNoteCollector();
    let t = 0;
    for (let i = 0; i < 30; i += 1, t += STEP) {
      c.push({ timeMs: t, hz: hz(i % 2 === 0 ? 60 : 62), clarity: 0.95, levelDb: -20 }, true);
    }
    const s = c.finish();
    expect(s.eventCount).toBe(0);
    expect(s.unstableEvents).toBeGreaterThanOrEqual(1);
    expect(s.notedMs).toBe(0);
    expect(s.phraseCount).toBe(0);
  });

  it('drops an octave-jumping event and counts octave frames of a kept one', () => {
    const jumping = createNoteCollector();
    let t = 0;
    for (let i = 0; i < 60; i += 1, t += STEP) {
      jumping.push({ timeMs: t, hz: hz(i % 4 === 0 ? 72 : 60), clarity: 0.95, levelDb: -20 }, true);
    }
    const j = jumping.finish();
    expect(j.eventCount).toBe(0);
    expect(j.unstableEvents).toBeGreaterThanOrEqual(1);

    const steady = createNoteCollector();
    for (let i = 0, ts = 0; i < 500; i += 1, ts += STEP) {
      steady.push({ timeMs: ts, hz: hz(i === 250 ? 72 : 60), clarity: 0.95, levelDb: -20 }, true);
    }
    const s = steady.finish();
    expect(s.eventCount).toBe(1);
    expect(s.octaveSuspectFrames).toBe(1);
    expect(s.octaveSuspectEvents).toBe(0);
    expect(s.keptFrames).toBeGreaterThan(400);
  });

  it('finish is idempotent and later frames are ignored', () => {
    const c = createNoteCollector();
    tone(c, 0, 60, 400);
    const first = c.finish();
    tone(c, 1000, 67, 400);
    const second = c.finish();
    expect(second).toEqual(first);
    second.pitchClassMs[0] = 999;
    expect(c.finish().pitchClassMs[0]).toBe(first.pitchClassMs[0]);
  });

  it('accepts frames as the listener hands them over', () => {
    const c = createNoteCollector();
    const frame: HeardFrame = { timeMs: 0, hz: hz(60), clarity: 0.95, levelDb: -20 };
    c.push(frame, true);
    expect(c.finish().eventCount).toBe(0); // one frame is shorter than a note
  });
});
