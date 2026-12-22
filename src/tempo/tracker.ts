/**
 * Estimates the tempo of live playing from raw microphone samples. Pure: no
 * Web Audio, no clock; time is counted in samples.
 *
 * About 100 times a second a short spectrum is compared with the one 30 ms
 * earlier; the summed rise ("novelty") peaks where a note starts. Once a second
 * the novelty of the last WINDOW_S seconds is autocorrelated: a tempo fits when
 * the note starts repeat at one, two, three and four of its beats. The window
 * still holds the playing for a while after it stops, so a tempo is named only
 * while notes keep starting.
 *
 * Note starts alone cannot tell 60 from 120 BPM, so with a reference tempo the
 * search stays near it. Without one, a mild preference for middle tempos is
 * used and the answer may be a multiple of what the player counts.
 *
 * The constants were tuned on synthetic takes made of real instrument samples,
 * not on phone recordings.
 */

const FFT_SIZE = 1024;
/** Input is averaged down to about this rate; onsets need nothing above 8 kHz. */
const TARGET_RATE = 22_050;
const TARGET_FPS = 100;
const BANDS = 30;
const LOW_HZ = 80;
const HIGH_HZ = 8000;
/** The spectrum is compared with the one this many frames back. */
const FLUX_LAG = 3;
const WINDOW_S = 8;
/** No estimate before this much sound was heard. */
const MIN_WINDOW_S = 4.8;
/** Below this the note starts are not regular enough to name a tempo. */
export const MIN_CONFIDENCE = 0.15;
const BEATS_COMPARED = 4;
const BLIND_LOW = 50;
const BLIND_HIGH = 180;
const BLIND_CENTRE = 95;
const BLIND_SPREAD_OCTAVES = 0.9;
/** The search range around a reference; under an octave wide, so half and double stay out. */
const REF_LOW = 0.74;
const REF_HIGH = 1.35;
const SMOOTHED_ESTIMATES = 3;
/** A rise counts as a note start when it reaches this share of the window's strong ones. */
const ONSET_SHARE = 0.3;
/** Which rise from the top is "strong", so that one bump louder than the playing does not set the level. */
const STRONG_RANK = 5;
/** The playing has stopped when no note started for this many beats, and at least QUIET_S seconds. */
const QUIET_BEATS = 2;
const QUIET_S = 2;

export interface TempoTracker {
  /** Feeds mono samples. Returns the new reading when one is due (`null`: not sure), else `undefined`. */
  push(samples: Float32Array): number | null | undefined;
  /** The tempo the player set, or `null` when it is not known. */
  setReference(bpm: number | null): void;
}

const cosTable = new Float64Array(FFT_SIZE / 2);
const sinTable = new Float64Array(FFT_SIZE / 2);
const hann = new Float64Array(FFT_SIZE);
for (let i = 0; i < FFT_SIZE / 2; i += 1) {
  cosTable[i] = Math.cos((2 * Math.PI * i) / FFT_SIZE);
  sinTable[i] = Math.sin((2 * Math.PI * i) / FFT_SIZE);
}
for (let i = 0; i < FFT_SIZE; i += 1) hann[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / FFT_SIZE);

/** In-place radix-2 FFT of FFT_SIZE points. */
function fft(re: Float64Array, im: Float64Array): void {
  for (let i = 1, j = 0; i < FFT_SIZE; i += 1) {
    let bit = FFT_SIZE >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const r = re[i];
      re[i] = re[j];
      re[j] = r;
      const m = im[i];
      im[i] = im[j];
      im[j] = m;
    }
  }
  for (let size = 2; size <= FFT_SIZE; size <<= 1) {
    const half = size >> 1;
    const stride = FFT_SIZE / size;
    for (let start = 0; start < FFT_SIZE; start += size) {
      for (let k = 0; k < half; k += 1) {
        const c = cosTable[k * stride];
        const s = sinTable[k * stride];
        const a = start + k;
        const b = a + half;
        const x = re[b] * c + im[b] * s;
        const y = im[b] * c - re[b] * s;
        re[b] = re[a] - x;
        im[b] = im[a] - y;
        re[a] += x;
        im[a] += y;
      }
    }
  }
}

const median = (values: readonly number[]) => [...values].sort((a, b) => a - b)[values.length >> 1];

/** The best tempo for a stretch of novelty and how clearly it repeats (0-1). */
export function estimateTempo(
  novelty: readonly number[],
  fps: number,
  reference: number | null,
): { bpm: number; confidence: number } | null {
  const n = novelty.length;
  // Peaks above the local mean (half a second), lightly smoothed, zero mean.
  const reach = Math.round(fps / 4);
  const peaks = new Float64Array(n);
  let sum = 0;
  for (let j = 0; j < Math.min(n, reach); j += 1) sum += novelty[j];
  let count = Math.min(n, reach);
  for (let i = 0; i < n; i += 1) {
    if (i + reach < n) {
      sum += novelty[i + reach];
      count += 1;
    }
    if (i - reach - 1 >= 0) {
      sum -= novelty[i - reach - 1];
      count -= 1;
    }
    peaks[i] = Math.max(0, novelty[i] - sum / count);
  }
  const curve = new Float64Array(n);
  let mean = 0;
  for (let i = 0; i < n; i += 1) {
    curve[i] =
      ((peaks[i - 2] ?? 0) + 2 * (peaks[i - 1] ?? 0) + 3 * peaks[i] + 2 * (peaks[i + 1] ?? 0) + (peaks[i + 2] ?? 0)) / 9;
    mean += curve[i] / n;
  }
  for (let i = 0; i < n; i += 1) curve[i] -= mean;

  const low = reference ? reference * REF_LOW : BLIND_LOW;
  const high = reference ? reference * REF_HIGH : BLIND_HIGH;
  const maxLag = Math.min(n - 2, Math.ceil(((fps * 60) / low) * BEATS_COMPARED) + 1);
  const correlation = new Float64Array(maxLag + 1);
  for (let lag = 0; lag <= maxLag; lag += 1) {
    let total = 0;
    for (let i = lag; i < n; i += 1) total += curve[i] * curve[i - lag];
    // Half of the shrinking overlap is made up for: long lags count, but less.
    correlation[lag] = total / (n - lag * 0.5);
  }
  if (!(correlation[0] > 0)) return null;
  const at = (lag: number) => {
    const i = Math.floor(lag);
    return i + 1 > maxLag ? 0 : correlation[i] + (lag - i) * (correlation[i + 1] - correlation[i]);
  };

  let bpm = 0;
  let confidence = -Infinity;
  for (let candidate = low; candidate <= high; candidate *= 1.004) {
    const beat = (fps * 60) / candidate;
    let score = 0;
    for (let k = 1; k <= BEATS_COMPARED; k += 1) score += at(k * beat);
    score /= BEATS_COMPARED * correlation[0];
    if (!reference) score *= Math.exp(-0.5 * (Math.log2(candidate / BLIND_CENTRE) / BLIND_SPREAD_OCTAVES) ** 2);
    if (score > confidence) {
      confidence = score;
      bpm = candidate;
    }
  }
  return { bpm, confidence };
}

/** Whether a note started lately, judged against the note starts of the whole window. */
function stillPlaying(novelty: readonly number[], fps: number, bpm: number): boolean {
  const strong = [...novelty].sort((a, b) => b - a)[STRONG_RANK - 1];
  const lately = Math.round(Math.max(QUIET_S, (QUIET_BEATS * 60) / bpm) * fps);
  return novelty.slice(-lately).some((rise) => rise > strong * ONSET_SHARE);
}

export function createTempoTracker(sampleRate: number, initialReference: number | null = null): TempoTracker {
  const decimation = Math.max(1, Math.round(sampleRate / TARGET_RATE));
  const rate = sampleRate / decimation;
  const hop = Math.round(rate / TARGET_FPS);
  const fps = rate / hop;
  const windowFrames = Math.round(WINDOW_S * fps);
  const minFrames = Math.round(MIN_WINDOW_S * fps);
  const estimateEvery = Math.round(fps);
  const edges = Array.from({ length: BANDS + 2 }, (_, i) =>
    Math.round((LOW_HZ * (HIGH_HZ / LOW_HZ) ** (i / (BANDS + 1)) * FFT_SIZE) / rate),
  );

  let reference = initialReference;
  const ring = new Float32Array(FFT_SIZE);
  let written = 0;
  let sinceFrame = 0;
  let partial = 0;
  let partialCount = 0;
  const re = new Float64Array(FFT_SIZE);
  const im = new Float64Array(FFT_SIZE);
  const spectra: Float64Array[] = [];
  const novelty: number[] = [];
  let sinceEstimate = 0;
  let recent: number[] = [];

  const frame = () => {
    for (let i = 0; i < FFT_SIZE; i += 1) re[i] = ring[(written + i) % FFT_SIZE] * hann[i];
    im.fill(0);
    fft(re, im);
    const bands = new Float64Array(BANDS);
    for (let b = 0; b < BANDS; b += 1) {
      const from = edges[b];
      const to = Math.min(FFT_SIZE / 2, Math.max(from + 1, edges[b + 2]));
      let total = 0;
      for (let i = from; i < to; i += 1) total += Math.hypot(re[i], im[i]);
      bands[b] = Math.log1p((total / (to - from)) * 2);
    }
    spectra.push(bands);
    if (spectra.length <= FLUX_LAG) return;
    const before = spectra.shift() as Float64Array;
    let rise = 0;
    for (let b = 0; b < BANDS; b += 1) rise += Math.max(0, bands[b] - before[b]);
    novelty.push(rise);
    if (novelty.length > windowFrames) novelty.shift();
    sinceEstimate += 1;
  };

  const read = (): number | null | undefined => {
    if (novelty.length < minFrames) return undefined;
    const estimate = estimateTempo(novelty, fps, reference);
    if (!estimate || estimate.confidence < MIN_CONFIDENCE || !stillPlaying(novelty, fps, estimate.bpm)) {
      recent = [];
      return null;
    }
    recent.push(estimate.bpm);
    if (recent.length > SMOOTHED_ESTIMATES) recent.shift();
    return Math.round(median(recent));
  };

  return {
    push(samples) {
      let reading: number | null | undefined;
      for (let i = 0; i < samples.length; i += 1) {
        partial += samples[i];
        partialCount += 1;
        if (partialCount < decimation) continue;
        ring[written % FFT_SIZE] = partial / decimation;
        partial = 0;
        partialCount = 0;
        written += 1;
        sinceFrame += 1;
        if (written < FFT_SIZE || sinceFrame < hop) continue;
        sinceFrame = 0;
        frame();
        if (sinceEstimate >= estimateEvery) {
          sinceEstimate = 0;
          const due = read();
          if (due !== undefined) reading = due;
        }
      }
      return reading;
    },
    setReference(bpm) {
      if (bpm === reference) return;
      reference = bpm;
      recent = [];
    },
  };
}
