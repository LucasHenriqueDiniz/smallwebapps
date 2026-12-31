import { useCallback, useEffect, useRef, useState } from "react";
import type { Piece } from "./piece";

export type Player = {
  /** Where it is, or where somebody pointed when the browser cannot play it. */
  time: number;
  isPlaying: boolean;
  /** False once the browser said it cannot play this one. */
  canPlay: boolean;
  /** For the `<audio>` or `<video>` that plays it. */
  attach: (media: HTMLMediaElement | null) => void;
  seek: (seconds: number) => void;
  /** Plays from the first mark and stops at the second, or pauses what is playing. */
  playPiece: (piece: Piece) => void;
};

export function usePlayer(): Player {
  const [media, attach] = useState<HTMLMediaElement | null>(null);
  const [time, setTime] = useState(0);
  const [isPlaying, setPlaying] = useState(false);
  const [canPlay, setCanPlay] = useState(true);
  const stopAt = useRef<number | null>(null);

  useEffect(() => {
    if (!media) return;
    setTime(0);
    setCanPlay(!media.error);
    let frame = 0;
    const follow = () => {
      if (stopAt.current !== null && media.currentTime >= stopAt.current) {
        media.pause();
        media.currentTime = stopAt.current;
        stopAt.current = null;
      }
      setTime(media.currentTime);
      if (!media.paused) frame = requestAnimationFrame(follow);
    };
    const on: Record<string, () => void> = {
      play: () => { setPlaying(true); frame = requestAnimationFrame(follow); },
      pause: () => { setPlaying(false); stopAt.current = null; },
      seeked: () => setTime(media.currentTime),
      timeupdate: () => setTime(media.currentTime),
      error: () => setCanPlay(false),
    };
    for (const [name, run] of Object.entries(on)) media.addEventListener(name, run);
    return () => {
      cancelAnimationFrame(frame);
      for (const [name, run] of Object.entries(on)) media.removeEventListener(name, run);
    };
  }, [media]);

  const seek = useCallback((seconds: number) => {
    setTime(seconds);
    if (media) media.currentTime = seconds;
  }, [media]);

  const playPiece = useCallback(({ start, end }: Piece) => {
    if (!media) return;
    if (!media.paused) return media.pause();
    media.currentTime = start;
    // Set after the jump: the pause and seek events before it would clear it.
    void media.play().then(() => { stopAt.current = end; }, () => undefined);
  }, [media]);

  return { time, isPlaying, canPlay, attach, seek, playPiece };
}
