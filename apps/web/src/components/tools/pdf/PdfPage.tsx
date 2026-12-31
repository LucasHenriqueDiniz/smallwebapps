import { useEffect, useRef, useState, type ReactNode } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import "../boxes/boxes.css";

type Props = {
  pdf: PDFDocumentProxy;
  number: number;
  /** Width over height, before this page has been looked at. Most documents have one size of page. */
  shape: number;
  /** `print` shows it as it would come out on paper. */
  intent?: "display" | "print";
  /** What lies over the page. It gets the page's own shape. */
  children: (shape: number) => ReactNode;
};

/** A page is drawn a screen before it is reached. */
const NEAR = "100% 0px";
/** Sharp on any screen, and small enough for a phone to hold a few at once. */
const WIDEST = 1800;
/** Of a receipt two meters long, a phone would draw nothing at all. */
const LARGEST_AREA = 6_000_000;

/**
 * One page of a PDF. It is drawn when it comes near the screen and let go when it
 * leaves, so a document of 500 pages takes the memory of three.
 */
export function PdfPage({ pdf, number, shape: guess, intent = "display", children }: Props) {
  const sheet = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [isNear, setNear] = useState(false);
  const [shape, setShape] = useState(guess);
  const [isBlank, setBlank] = useState(false);

  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: NEAR });
    watcher.observe(sheet.current!);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    if (!isNear) return;
    const element = canvas.current!;
    let task: RenderTask | null = null;
    let isGone = false;

    async function draw() {
      const page = await pdf.getPage(number);
      if (isGone) return;
      const whole = page.getViewport({ scale: 1 });
      setShape(whole.width / whole.height);
      setBlank(false);
      const width = Math.min(WIDEST, sheet.current!.clientWidth * window.devicePixelRatio, Math.sqrt((LARGEST_AREA * whole.width) / whole.height));
      const viewport = page.getViewport({ scale: width / whole.width });
      Object.assign(element, { width: Math.round(viewport.width), height: Math.round(viewport.height) });
      task = page.render({ canvas: element, viewport, intent });
      await task.promise;
      page.cleanup();
    }

    draw().catch(() => { if (!isGone) setBlank(true); });
    return () => {
      isGone = true;
      task?.cancel();
      Object.assign(element, { width: 0, height: 0 });
    };
  }, [isNear, pdf, number, intent]);

  return (
    <div ref={sheet} className="pdf-page" style={{ aspectRatio: shape }}>
      <canvas ref={canvas} role="img" aria-label={`Page ${number}`} />
      {isBlank && <p>This page could not be drawn. It is still in the file.</p>}
      {children(shape)}
    </div>
  );
}
