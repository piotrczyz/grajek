/** Compact on-device audio: Float32 samples <-> 16-bit mono PCM. */

const SCALE = 32767;

/** Joins the chunks and encodes them as Int16 PCM (clamped to [-1, 1]). */
export function encodePcm(chunks: readonly Float32Array[]): ArrayBuffer {
  let length = 0;
  for (const chunk of chunks) length += chunk.length;
  const out = new Int16Array(length);
  let at = 0;
  for (const chunk of chunks) {
    for (let i = 0; i < chunk.length; i += 1) {
      const v = Math.max(-1, Math.min(1, chunk[i]));
      out[at] = Math.round(v * SCALE);
      at += 1;
    }
  }
  return out.buffer;
}

export function decodePcm(buffer: ArrayBuffer): Float32Array {
  const input = new Int16Array(buffer);
  const out = new Float32Array(input.length);
  for (let i = 0; i < input.length; i += 1) out[i] = input[i] / SCALE;
  return out;
}
