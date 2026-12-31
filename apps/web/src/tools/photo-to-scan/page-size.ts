/** How large a page is in pixels and on paper, and where the picture of the sheet goes on it. */
import { PAPER_MM, paperOf, proportion, snapped, type PaperName } from "./aspect";
import type { Quad } from "./quad";
import { sideLengths } from "./quad";

export type PaperChoice = PaperName | "sheet";
export const DPI = 200;
/** A sheet that is no paper we know is given this long side. */
const LONG_SIDE_MM = 297;
/** The page is never much finer than the photo it comes from. */
const MOST_ENLARGED = 1.2;

export const pointsOf = (millimetres: number) => (millimetres / 25.4) * 72;
const pixelsOf = (millimetres: number) => (millimetres / 25.4) * DPI;

/** The paper page in millimetres, turned the way the sheet lies. */
export function paperFor(ratio: number, choice: PaperChoice): { width: number; height: number } {
  const name = choice === "sheet" ? paperOf(ratio) : choice;
  const [short, long] = name ? PAPER_MM[name] : [LONG_SIDE_MM * Math.min(ratio, 1 / ratio), LONG_SIDE_MM];
  return ratio > 1 ? { width: long, height: short } : { width: short, height: long };
}

/** The picture as large as fits on the page, in its middle. In millimetres, from the top left. */
export function placeOn(page: { width: number; height: number }, ratio: number) {
  const width = Math.min(page.width, page.height * ratio);
  const height = width / ratio;
  return { x: (page.width - width) / 2, y: (page.height - height) / 2, width, height };
}

/**
 * The size of the flattened sheet. `quad` is in pixels of the photo, already
 * turned the way the page is to stand.
 */
export function flatSize(quad: Quad, photoWidth: number, photoHeight: number, choice: PaperChoice, limit = Infinity) {
  const ratio = snapped(proportion(quad, photoWidth, photoHeight));
  const spot = placeOn(paperFor(ratio, choice), ratio);
  const [top, right, bottom, left] = sideLengths(quad);
  const inPhoto = Math.max(top, bottom, right, left) * MOST_ENLARGED;
  const long = Math.min(Math.max(pixelsOf(spot.width), pixelsOf(spot.height)), inPhoto, limit);
  const [width, height] = ratio > 1 ? [long, long / ratio] : [long * ratio, long];
  return { width: Math.max(8, Math.round(width)), height: Math.max(8, Math.round(height)), ratio };
}
