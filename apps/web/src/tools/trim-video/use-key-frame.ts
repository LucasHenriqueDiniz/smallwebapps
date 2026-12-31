import { useEffect, useState } from "react";
import type { Video } from "./open-video";

/** A handle in motion asks for one frame after another; only where it rests is looked up. */
const REST_MS = 150;

/** Where a copy from `mark` would have to start, or null until that is known. */
export function useKeyFrame(video: Video | null, mark: number): { mark: number; key: number } | null {
  const [found, setFound] = useState<{ video: Video; mark: number; key: number } | null>(null);

  useEffect(() => {
    if (!video) return;
    let isLate = false;
    const wait = setTimeout(() => {
      void video.keyBefore(mark).then((key) => { if (!isLate) setFound({ video, mark, key }); }, () => undefined);
    }, REST_MS);
    return () => {
      isLate = true;
      clearTimeout(wait);
    };
  }, [video, mark]);

  return found && found.video === video && found.mark === mark ? found : null;
}
