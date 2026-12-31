import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { queueOf } from "./queue";

/** A thumbnail is drawn a screen before it is reached, and let go when it is left behind. */
const NEAR = "100% 0px";
const add = queueOf(3);

export function Thumb({ pdf, page: number, turn }: { pdf: PDFDocumentProxy; page: number; turn: number }) {
  const frame = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [isNear, setNear] = useState(false);
  const [isBlank, setBlank] = useState(false);

  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: NEAR });
    watcher.observe(frame.current!);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    if (!isNear) return;
    const element = canvas.current!;
    let task: RenderTask | null = null;
    let isGone = false;
    const forget = add(async () => {
      try {
        const page = await pdf.getPage(number);
        if (isGone) return;
        const whole = page.getViewport({ scale: 1 });
        const side = frame.current!.clientWidth * Math.min(2, window.devicePixelRatio);
        const viewport = page.getViewport({ scale: side / Math.max(whole.width, whole.height) });
        Object.assign(element, { width: Math.round(viewport.width), height: Math.round(viewport.height) });
        task = page.render({ canvas: element, viewport });
        await task.promise;
        page.cleanup();
      } catch {
        if (!isGone) setBlank(true);
      }
    });
    return () => {
      isGone = true;
      forget();
      task?.cancel();
      Object.assign(element, { width: 0, height: 0 });
    };
  }, [isNear, pdf, number]);

  return (
    <span ref={frame} className="arrange-frame">
      <canvas ref={canvas} style={{ transform: `rotate(${turn * 90}deg)` }} aria-hidden="true" />
      {isBlank && <span>No preview. The page is still in the file.</span>}
    </span>
  );
}
