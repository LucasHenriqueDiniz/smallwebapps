/** The page as it will look, drawn again shortly after anything about it changes. */
import { useEffect, useRef, useState } from "react";
import type { Look } from "./clean";
import type { PaperChoice } from "./page-size";
import { flatPage, type Page } from "./pages";

type Props = { page: Page; look: Look; choice?: PaperChoice; limit: number; label: string };

/** Long enough for a corner being dragged to settle. */
const SETTLE_MS = 150;

export function FlatView({ page, look, choice = "sheet", limit, label }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let isOld = false;
    const timer = setTimeout(async () => {
      try {
        const { pixels } = await flatPage(page.view, page, look, choice, limit);
        const element = canvas.current;
        if (isOld || !element) return;
        Object.assign(element, { width: pixels.width, height: pixels.height });
        element.getContext("2d")!.putImageData(new ImageData(pixels.data, pixels.width, pixels.height), 0, 0);
        setFailed(false);
      } catch {
        if (!isOld) setFailed(true);
      }
    }, SETTLE_MS);
    return () => {
      isOld = true;
      clearTimeout(timer);
    };
  }, [page, look, choice, limit]);

  return (
    <>
      <canvas ref={canvas} role="img" aria-label={label} />
      {failed && <span className="ps-failed" role="alert">This page could not be straightened. Move a corner to try again.</span>}
    </>
  );
}
