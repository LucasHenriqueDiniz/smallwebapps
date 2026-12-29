import type { PageViewport } from "pdfjs-dist";
import { inside, type Place } from "@/components/tools/boxes/box";

/** Width over height, of a page as it shows or of a stamp. */
export type Shape = number;

/** A stamp on the page: this wide, as high as its shape asks for, both in shares of the page. */
export function fitted(corner: { x: number; y: number }, width: number, stamp: Shape, page: Shape): Place {
  const h = (width * page) / stamp;
  // A tall one on a wide page would hang out of it.
  const scale = Math.min(1, 1 / h);
  return inside({ ...corner, w: width * scale, h: h * scale });
}

/** The same spot on a page of another shape, measured from the bottom, where people sign. */
export function onAnother(place: Place, stamp: Shape, from: Shape, to: Shape): Place {
  if (from === to) return place;
  const { w, h } = fitted(place, place.w, stamp, to);
  const gap = ((1 - place.y - place.h) * to) / from;
  return inside({ x: place.x, y: 1 - gap - h, w, h });
}

type Page = Pick<PageViewport, "width" | "height" | "convertToPdfPoint">;

/**
 * Where to draw a stamp in the PDF so that it falls where it was put on the screen.
 *
 * A PDF page may start anywhere, show only a crop of itself and be turned by
 * /Rotate, and a drawing ignores all three. The viewport that rendered the page
 * knows them, so three corners go through it and the drawing is read off those.
 */
export function drawingOn({ width, height, convertToPdfPoint }: Page, { x, y, w, h }: Place) {
  const inPdf = (shareX: number, shareY: number) => convertToPdfPoint(shareX * width, shareY * height) as [number, number];
  const [bottomLeft, bottomRight, topLeft] = [inPdf(x, y + h), inPdf(x + w, y + h), inPdf(x, y)];
  const across = [bottomRight[0] - bottomLeft[0], bottomRight[1] - bottomLeft[1]] as const;
  const up = [topLeft[0] - bottomLeft[0], topLeft[1] - bottomLeft[1]] as const;
  return {
    x: bottomLeft[0],
    y: bottomLeft[1],
    width: Math.hypot(...across),
    height: Math.hypot(...up),
    rotation: (Math.atan2(across[1], across[0]) * 180) / Math.PI,
  };
}
