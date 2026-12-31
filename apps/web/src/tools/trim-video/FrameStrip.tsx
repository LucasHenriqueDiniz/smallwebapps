import { useEffect, useRef } from "react";
import type { InputVideoTrack } from "mediabunny";
import { drawFrames } from "./frames";

/** Waits for a handle to rest before it decodes another ten frames. */
const REST_MS = 250;

/** Frames of one stretch. When the browser cannot decode them, the strip stays plain and the handles still work. */
export function FrameStrip({ track, from, to }: { track: InputVideoTrack | null; from: number; to: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!track) return;
    let isLate = false;
    const wait = setTimeout(() => {
      void drawFrames(canvas.current!, track, from, to, () => isLate).catch(() => undefined);
    }, REST_MS);
    return () => {
      isLate = true;
      clearTimeout(wait);
    };
  }, [track, from, to]);

  return <canvas ref={canvas} className="frame-strip" aria-hidden="true" />;
}
