import type { PageViewport } from "pdfjs-dist";

/** The left edge of a recognized word, in pixels from the top left corner of the rendered page. */
export interface WordEdge {
  x0: number;
  y0: number;
  y1: number;
}

/**
 * Where to draw a word in the PDF so that it covers the same word in the scan.
 *
 * The rendered page and the PDF page do not share an origin. A page may start
 * anywhere, show only a crop of itself and be turned by /Rotate, and a drawing
 * ignores all three. The viewport that rendered the page knows them.
 */
export function placeWord({ x0, y0, y1 }: WordEdge, viewport: Pick<PageViewport, "convertToPdfPoint">) {
  const [x, y] = viewport.convertToPdfPoint(x0, y1);
  const [topX, topY] = viewport.convertToPdfPoint(x0, y0);
  // The edge points up the page, and text runs a quarter turn to the right of it:
  // no rotation at all when the page is upright.
  const up = Math.atan2(topY - y, topX - x);
  return { x, y, size: Math.hypot(topX - x, topY - y), rotation: (up * 180) / Math.PI - 90 };
}
