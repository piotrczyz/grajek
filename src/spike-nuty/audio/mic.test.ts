import { afterEach, describe, expect, it, vi } from "vitest";
import { MicError, classifyMicLabel, openMic } from "./mic.ts";

const ctx = { createMediaStreamSource: vi.fn() } as unknown as AudioContext;

function stubMediaDevices(value: unknown) {
  vi.stubGlobal("navigator", { mediaDevices: value });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

async function kindOf(promise: Promise<unknown>) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(MicError);
  return (error as MicError).kind;
}

describe("openMic", () => {
  it("maps NotAllowedError to denied", async () => {
    stubMediaDevices({
      getUserMedia: () =>
        Promise.reject(new DOMException("no", "NotAllowedError")),
    });
    expect(await kindOf(openMic(ctx))).toBe("denied");
  });

  it("maps SecurityError to denied", async () => {
    stubMediaDevices({
      getUserMedia: () =>
        Promise.reject(new DOMException("no", "SecurityError")),
    });
    expect(await kindOf(openMic(ctx))).toBe("denied");
  });

  it("maps a missing navigator.mediaDevices to unavailable", async () => {
    stubMediaDevices(undefined);
    expect(await kindOf(openMic(ctx))).toBe("unavailable");
  });

  it("maps NotFoundError to unavailable and anything else to other", async () => {
    stubMediaDevices({
      getUserMedia: () =>
        Promise.reject(new DOMException("none", "NotFoundError")),
    });
    expect(await kindOf(openMic(ctx))).toBe("unavailable");
    stubMediaDevices({ getUserMedia: () => Promise.reject(new Error("boom")) });
    expect(await kindOf(openMic(ctx))).toBe("other");
  });

  it("asks for the microphone with voice processing off", async () => {
    const stream = { getTracks: () => [] };
    const getUserMedia = vi.fn(() => Promise.resolve(stream));
    stubMediaDevices({ getUserMedia });
    const source = { disconnect: vi.fn() };
    const okCtx = {
      createMediaStreamSource: vi.fn(() => source),
    } as unknown as AudioContext;
    const mic = await openMic(okCtx);
    expect(getUserMedia).toHaveBeenCalledWith({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
    expect(mic.source).toBe(source);
  });

  describe("built-in microphone preference", () => {
    const flags = {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    };

    function fakeStream(deviceId: string, label: string) {
      const track = { label, stop: vi.fn(), getSettings: () => ({ deviceId }) };
      return { track, getTracks: () => [track], getAudioTracks: () => [track] };
    }

    function setup(opts: {
      first: ReturnType<typeof fakeStream>;
      devices?: unknown;
      second?: () => Promise<unknown>;
    }) {
      const getUserMedia = vi
        .fn()
        .mockResolvedValueOnce(opts.first)
        .mockImplementation(
          opts.second ?? (() => Promise.reject(new Error("unexpected"))),
        );
      const mediaDevices: Record<string, unknown> = { getUserMedia };
      if (opts.devices !== undefined) {
        mediaDevices.enumerateDevices = () =>
          opts.devices instanceof Error
            ? Promise.reject(opts.devices)
            : Promise.resolve(opts.devices);
      }
      stubMediaDevices(mediaDevices);
      const source = { disconnect: vi.fn() };
      const mockCtx = {
        createMediaStreamSource: vi.fn(() => source),
      } as unknown as AudioContext;
      return { getUserMedia, source, mockCtx };
    }

    const airpods = {
      kind: "audioinput",
      deviceId: "air",
      label: "AirPods Pro",
    };
    const phone = {
      kind: "audioinput",
      deviceId: "phone",
      label: "iPhone Microphone",
    };

    it("switches to the built-in microphone when the default is a headset", async () => {
      const first = fakeStream("air", "AirPods Pro");
      const second = fakeStream("phone", "iPhone Microphone");
      const { getUserMedia, source, mockCtx } = setup({
        first,
        devices: [airpods, phone],
        second: () => Promise.resolve(second),
      });
      const mic = await openMic(mockCtx);
      expect(getUserMedia).toHaveBeenCalledTimes(2);
      expect(getUserMedia).toHaveBeenLastCalledWith({
        audio: { ...flags, deviceId: { exact: "phone" } },
      });
      expect(first.track.stop).toHaveBeenCalled();
      expect(mockCtx.createMediaStreamSource).toHaveBeenCalledWith(second);
      expect(second.track.stop).not.toHaveBeenCalled();
      mic.stop();
      expect(source.disconnect).toHaveBeenCalled();
      expect(second.track.stop).toHaveBeenCalled();
    });

    it("uses one call when the default is already built-in", async () => {
      const first = fakeStream("phone", "iPhone Microphone");
      const { getUserMedia, mockCtx } = setup({
        first,
        devices: [phone, airpods],
      });
      await openMic(mockCtx);
      expect(getUserMedia).toHaveBeenCalledTimes(1);
      expect(first.track.stop).not.toHaveBeenCalled();
    });

    it("uses one call when no built-in candidate exists", async () => {
      const first = fakeStream("air", "AirPods Pro");
      const { getUserMedia, mockCtx } = setup({ first, devices: [airpods] });
      await openMic(mockCtx);
      expect(getUserMedia).toHaveBeenCalledTimes(1);
      expect(first.track.stop).not.toHaveBeenCalled();
    });

    it("never picks an external-looking device", async () => {
      const first = fakeStream("air", "AirPods Pro");
      const buds = {
        kind: "audioinput",
        deviceId: "buds",
        label: "Galaxy Buds built-in",
      };
      const { getUserMedia, mockCtx } = setup({
        first,
        devices: [
          airpods,
          buds,
          { kind: "audiooutput", deviceId: "o", label: "iPhone Speaker" },
        ],
      });
      await openMic(mockCtx);
      expect(getUserMedia).toHaveBeenCalledTimes(1);
    });

    it("keeps the first stream when the second getUserMedia rejects", async () => {
      const first = fakeStream("air", "AirPods Pro");
      const { mockCtx } = setup({
        first,
        devices: [airpods, phone],
        second: () => Promise.reject(new DOMException("no", "NotAllowedError")),
      });
      await openMic(mockCtx);
      expect(mockCtx.createMediaStreamSource).toHaveBeenCalledWith(first);
      expect(first.track.stop).not.toHaveBeenCalled();
    });

    it("keeps the first stream and stops the second when the deviceId differs", async () => {
      const first = fakeStream("air", "AirPods Pro");
      const second = fakeStream("other", "Something");
      const { mockCtx } = setup({
        first,
        devices: [airpods, phone],
        second: () => Promise.resolve(second),
      });
      await openMic(mockCtx);
      expect(mockCtx.createMediaStreamSource).toHaveBeenCalledWith(first);
      expect(second.track.stop).toHaveBeenCalled();
      expect(first.track.stop).not.toHaveBeenCalled();
    });

    it("keeps the first stream when enumerateDevices is missing or rejects", async () => {
      const first = fakeStream("air", "AirPods Pro");
      const a = setup({ first });
      await openMic(a.mockCtx);
      expect(a.getUserMedia).toHaveBeenCalledTimes(1);
      const b = setup({ first, devices: new Error("boom") });
      await openMic(b.mockCtx);
      expect(b.getUserMedia).toHaveBeenCalledTimes(1);
      expect(first.track.stop).not.toHaveBeenCalled();
    });

    it("still reports denied when the first call is refused", async () => {
      const enumerateDevices = vi.fn();
      stubMediaDevices({
        enumerateDevices,
        getUserMedia: () =>
          Promise.reject(new DOMException("no", "NotAllowedError")),
      });
      expect(await kindOf(openMic(ctx))).toBe("denied");
      expect(enumerateDevices).not.toHaveBeenCalled();
    });
  });
});

describe("classifyMicLabel", () => {
  it("recognises built-in, external and unknown labels", () => {
    expect(classifyMicLabel("iPhone Microphone")).toBe("builtin");
    expect(classifyMicLabel("Mikrofon wbudowany")).toBe("builtin");
    expect(classifyMicLabel("Built-in Microphone")).toBe("builtin");
    expect(classifyMicLabel("AirPods Pro")).toBe("external");
    expect(classifyMicLabel("Bluetooth Headset")).toBe("external");
    expect(classifyMicLabel("iPhone Bluetooth headset")).toBe("external");
    expect(classifyMicLabel("Fake Default Audio Input")).toBe("unknown");
    expect(classifyMicLabel("")).toBe("unknown");
  });
});
