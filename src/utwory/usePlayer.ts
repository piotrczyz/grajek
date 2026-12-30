import { useCallback, useEffect, useRef, useState } from 'react';
import type { Piece, Place } from './piece.ts';
import { play, type PlayOptions } from './player.ts';

export interface PlayerState {
  playing: boolean;
  place: Place | null;
  countIn: number | null;
}

const IDLE: PlayerState = { playing: false, place: null, countIn: null };

/** One player for a screen; stops and lets the sound go when the screen closes. */
export function usePlayer() {
  const [state, setState] = useState<PlayerState>(IDLE);
  const ctxRef = useRef<AudioContext | null>(null);
  const stopRef = useRef<(() => void) | null>(null);

  const stop = useCallback(() => {
    stopRef.current?.();
    stopRef.current = null;
    setState(IDLE);
  }, []);

  /** Call from a tap: phones allow sound only then. */
  const start = useCallback(
    (piece: Piece, options: Omit<PlayOptions, 'onPlace' | 'onEnd'>) => {
      stopRef.current?.();
      const ctx = (ctxRef.current ??= new AudioContext());
      void ctx.resume();
      setState({ playing: true, place: null, countIn: null });
      stopRef.current = play(ctx, piece, {
        ...options,
        onPlace: (place, countIn) => setState({ playing: true, place, countIn }),
        onEnd: () => {
          stopRef.current = null;
          setState(IDLE);
        },
      });
    },
    [],
  );

  useEffect(
    () => () => {
      stopRef.current?.();
      void ctxRef.current?.close();
      stopRef.current = null;
      ctxRef.current = null;
    },
    [],
  );

  return { ...state, start, stop };
}
