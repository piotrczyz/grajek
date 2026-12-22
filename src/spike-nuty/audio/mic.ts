// Microphone access for the spike: voice processing off (it distorts sustained
// tones and level), failures mapped to typed errors the screen can explain.

export type MicErrorKind = "denied" | "unavailable" | "other";

export class MicError extends Error {
  readonly kind: MicErrorKind;

  constructor(kind: MicErrorKind, message?: string) {
    super(message ?? kind);
    this.name = "MicError";
    this.kind = kind;
  }
}

export interface Mic {
  source: MediaStreamAudioSourceNode;
  stop(): void;
}

/** The AudioContext, created inside the Start tap (iOS needs a user gesture). */
export function createAudioContext(): AudioContext {
  return new AudioContext();
}

function errorName(error: unknown): string {
  if (typeof error === "object" && error !== null && "name" in error) {
    return String((error as { name: unknown }).name);
  }
  return "";
}

function toMicError(error: unknown): MicError {
  const name = errorName(error);
  if (name === "NotAllowedError" || name === "SecurityError")
    return new MicError("denied", name);
  if (name === "NotFoundError" || name === "OverconstrainedError") {
    return new MicError("unavailable", name);
  }
  return new MicError("other", name || String(error));
}

export type MicLabelKind = "builtin" | "external" | "unknown";

const EXTERNAL_LABEL =
  /bluetooth|airpods|headset|headphone|earbuds|buds|usb|hands-?free/i;
const BUILTIN_LABEL = /iphone|ipad|built-?in|internal|wbudowan/i;

/**
 * Classifies a microphone by its (localized, permission-gated) label. External
 * wins over built-in: "iPhone Bluetooth headset" is not the phone's own mic.
 * Patterns are deliberately small; extend them after real-device tests.
 */
export function classifyMicLabel(label: string): MicLabelKind {
  if (EXTERNAL_LABEL.test(label)) return "external";
  if (BUILTIN_LABEL.test(label)) return "builtin";
  return "unknown";
}

const MIC_CONSTRAINTS = {
  echoCancellation: false,
  noiseSuppression: false,
  autoGainControl: false,
};

/**
 * With a headset as the default input the system routes sound to the headset
 * too. When the phone's own microphone can be identified, open it instead so the
 * output stays in the headphones. Never throws: any doubt keeps `first`.
 */
async function upgradeToBuiltIn(
  devices: MediaDevices,
  first: MediaStream,
): Promise<MediaStream> {
  try {
    const track = first.getAudioTracks?.()[0];
    if (!track || typeof devices.enumerateDevices !== "function") return first;
    const activeId = track.getSettings?.().deviceId;
    if (classifyMicLabel(track.label ?? "") === "builtin") return first;
    const list = await devices.enumerateDevices();
    const candidate = list.find(
      (d) =>
        d.kind === "audioinput" &&
        d.deviceId !== "" &&
        d.deviceId !== activeId &&
        classifyMicLabel(d.label) === "builtin",
    );
    if (!candidate) return first;
    const second = await devices.getUserMedia({
      audio: { ...MIC_CONSTRAINTS, deviceId: { exact: candidate.deviceId } },
    });
    const gotId = second.getAudioTracks?.()[0]?.getSettings?.().deviceId;
    if (gotId !== candidate.deviceId) {
      for (const t of second.getTracks()) t.stop();
      return first;
    }
    for (const t of first.getTracks()) t.stop();
    return second;
  } catch {
    return first;
  }
}

export async function openMic(ctx: AudioContext): Promise<Mic> {
  const devices =
    typeof navigator === "undefined" ? undefined : navigator.mediaDevices;
  if (!devices || typeof devices.getUserMedia !== "function") {
    throw new MicError("unavailable", "navigator.mediaDevices missing");
  }
  let stream: MediaStream;
  try {
    stream = await devices.getUserMedia({ audio: { ...MIC_CONSTRAINTS } });
  } catch (error) {
    throw toMicError(error);
  }
  stream = await upgradeToBuiltIn(devices, stream);
  const source = ctx.createMediaStreamSource(stream);
  const active = stream;
  return {
    source,
    stop() {
      source.disconnect();
      for (const track of active.getTracks()) track.stop();
    },
  };
}
