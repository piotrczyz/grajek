/**
 * The sound of each backing voice, built from short-lived Web Audio nodes (no
 * sample files, no network). Every node is disconnected when it ends; the only
 * persistent nodes are the master gain and the compressor made by
 * `createBackingOutput`. The master gain moves only when the player mutes or stops, so the
 * output level stays steady for the microphone counter (see the engine).
 */
import type { NoteEvent } from '../music/sequencer.ts';

export type BackingContext = Pick<
  AudioContext,
  | 'currentTime'
  | 'sampleRate'
  | 'destination'
  | 'createGain'
  | 'createOscillator'
  | 'createBiquadFilter'
  | 'createDynamicsCompressor'
  | 'createBuffer'
  | 'createBufferSource'
>;

export interface BackingOutput {
  /** Voices connect here. */
  input: AudioNode;
  master: GainNode;
}

export const MASTER_GAIN = 0.7;

/** Per-voice trim of velocity into gain: low-frequency and noise voices need more to be heard at the same velocity. */
const VOICE_GAIN = { pad: 0.9, bass: 1.2, comp: 1, kick: 2, hat: 1.6, lead: 1.6 } as const;

const noiseBuffers = new WeakMap<object, AudioBuffer>();

/** Master gain (constant) into a gentle compressor into the destination. */
export function createBackingOutput(ctx: BackingContext): BackingOutput {
  const master = ctx.createGain();
  master.gain.value = MASTER_GAIN;
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -14;
  compressor.knee.value = 24;
  compressor.ratio.value = 3;
  compressor.attack.value = 0.01;
  compressor.release.value = 0.25;
  master.connect(compressor);
  compressor.connect(ctx.destination);
  return { input: master, master };
}

const midiToHz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** Disconnects `nodes` when the source node ends, so nothing outlives its sound. */
function releaseWhenEnded(source: AudioScheduledSourceNode, ...nodes: AudioNode[]): void {
  source.onended = () => {
    source.disconnect();
    for (const node of nodes) node.disconnect();
  };
}

function pad(ctx: BackingContext, out: AudioNode, event: NoteEvent, at: number, sec: number): void {
  const peak = event.velocity * VOICE_GAIN.pad;
  const end = at + sec;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.value = midiToHz(event.midi ?? 60);
  osc.detune.value = (event.midi ?? 0) % 2 === 0 ? 4 : -4;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1400;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at);
  env.gain.linearRampToValueAtTime(peak, at + 0.12);
  env.gain.setValueAtTime(peak, end);
  env.gain.linearRampToValueAtTime(0.0001, end + 0.25);
  osc.connect(filter);
  filter.connect(env);
  env.connect(out);
  releaseWhenEnded(osc, filter, env);
  osc.start(at);
  osc.stop(end + 0.3);
}

function plucked(
  ctx: BackingContext,
  out: AudioNode,
  event: NoteEvent,
  at: number,
  sec: number,
  type: OscillatorType,
  cutoff: number,
  voiceGain: number,
): void {
  const peak = event.velocity * voiceGain;
  const end = at + Math.max(0.06, sec);
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.value = midiToHz(event.midi ?? 48);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at);
  env.gain.linearRampToValueAtTime(peak, at + 0.012);
  env.gain.exponentialRampToValueAtTime(peak * 0.25, end);
  env.gain.linearRampToValueAtTime(0.0001, end + 0.06);
  osc.connect(filter);
  filter.connect(env);
  env.connect(out);
  releaseWhenEnded(osc, filter, env);
  osc.start(at);
  osc.stop(end + 0.08);
}

function kick(ctx: BackingContext, out: AudioNode, event: NoteEvent, at: number): void {
  const peak = event.velocity * VOICE_GAIN.kick;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(130, at);
  osc.frequency.exponentialRampToValueAtTime(48, at + 0.12);
  const env = ctx.createGain();
  env.gain.setValueAtTime(peak, at);
  env.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
  osc.connect(env);
  env.connect(out);
  releaseWhenEnded(osc, env);
  osc.start(at);
  osc.stop(at + 0.25);
}

function noiseBufferOf(ctx: BackingContext): AudioBuffer {
  let buffer = noiseBuffers.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.1), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // A fixed pseudo-random sequence: deterministic and cheap.
    let seed = 12345;
    for (let i = 0; i < data.length; i += 1) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      data[i] = (seed / 0x7fffffff) * 2 - 1;
    }
    noiseBuffers.set(ctx, buffer);
  }
  return buffer;
}

function hat(ctx: BackingContext, out: AudioNode, event: NoteEvent, at: number): void {
  const peak = event.velocity * VOICE_GAIN.hat;
  const source = ctx.createBufferSource();
  source.buffer = noiseBufferOf(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 7000;
  const env = ctx.createGain();
  env.gain.setValueAtTime(peak, at);
  env.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
  source.connect(filter);
  filter.connect(env);
  env.connect(out);
  releaseWhenEnded(source, filter, env);
  source.start(at);
  source.stop(at + 0.08);
}

/**
 * Plays one note event starting at `atTime` (context time, seconds).
 * `secondsPerBeat` converts the event's beat durations to seconds.
 */
export function playEvent(
  ctx: BackingContext,
  destination: AudioNode,
  event: NoteEvent,
  atTime: number,
  secondsPerBeat: number,
): void {
  const sec = event.durationBeats * secondsPerBeat;
  switch (event.voice) {
    case 'pad':
      pad(ctx, destination, event, atTime, sec);
      break;
    case 'bass':
      plucked(ctx, destination, event, atTime, sec, 'triangle', 600, VOICE_GAIN.bass);
      break;
    case 'comp':
      plucked(ctx, destination, event, atTime, sec, 'triangle', 2200, VOICE_GAIN.comp);
      break;
    case 'lead':
      plucked(ctx, destination, event, atTime, sec, 'sine', 3200, VOICE_GAIN.lead);
      break;
    case 'kick':
      kick(ctx, destination, event, atTime);
      break;
    case 'hat':
      hat(ctx, destination, event, atTime);
      break;
  }
}
