// AudioWorklet processor `grajek-recorder` (Dograj się): copies the raw mono
// PCM of its input off the audio thread, in chunks, together with the context
// frame of each chunk's first sample, so the recorder can line the capture up
// with the base track on the same clock. A `{ type: 'stop' }` message flushes
// the rest, posts `{ done: true }` and ends the capture. Plain JS, precached
// by the service worker so it works offline.
const CHUNK_FRAMES = 4096;

class GrajekRecorder extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer = new Float32Array(CHUNK_FRAMES);
    this.filled = 0;
    this.startFrame = 0;
    this.stopped = false;
    this.port.onmessage = (event) => {
      if (event.data && event.data.type === 'stop') {
        this.flush();
        this.stopped = true;
        this.port.postMessage({ done: true });
      }
    };
  }

  flush() {
    if (this.filled === 0) return;
    const samples = this.buffer.slice(0, this.filled);
    this.port.postMessage({ startFrame: this.startFrame, samples }, [samples.buffer]);
    this.filled = 0;
  }

  process(inputs) {
    if (this.stopped) return false;
    const channel = inputs[0] && inputs[0][0];
    if (!channel) return true;
    let read = 0;
    while (read < channel.length) {
      if (this.filled === 0) this.startFrame = currentFrame + read;
      const take = Math.min(channel.length - read, CHUNK_FRAMES - this.filled);
      this.buffer.set(channel.subarray(read, read + take), this.filled);
      this.filled += take;
      read += take;
      if (this.filled === CHUNK_FRAMES) this.flush();
    }
    return true;
  }
}

registerProcessor('grajek-recorder', GrajekRecorder);
