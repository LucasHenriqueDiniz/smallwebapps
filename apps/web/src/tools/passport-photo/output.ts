/** How many pixels the finished photo has, and whether the one dropped has enough of them. */
import type { PhotoDocument } from "./documents";
import type { Frame } from "./geometry";
import type { Sheet } from "./sheet";

export type Output = { width: number; height: number; dpi?: number; kilobytes?: [number, number] };

export const PRINT_DPI = 300;
export const pixelsOf = (millimetres: number, dpi: number) => Math.round((millimetres / 25.4) * dpi);

export function outputFor(doc: PhotoDocument, frame: Frame): Output {
  if (doc.unit === "mm") {
    const dpi = doc.dpi ?? PRINT_DPI;
    return { width: pixelsOf(doc.width, dpi), height: pixelsOf(doc.height, dpi), dpi };
  }
  const { width, height, largest, kilobytes } = doc;
  if (!largest) return { width, height, kilobytes };
  // As many pixels as the photo has, between the least and the most they take.
  const scale = Math.min(largest[1], Math.max(height, frame.height)) / height;
  const unit = Math.round((height * scale) / 4);
  return { width: unit * 3, height: unit * 4, kilobytes };
}

/** What Safari on an iPhone still draws. */
const LARGEST_CANVAS = 16_777_216;

/** The resolution of a sheet written as one picture: the document's own, or the usual one where that is too large to draw. */
export function sheetDpi({ width, height }: Sheet, dpi: number): number {
  return pixelsOf(width, dpi) * pixelsOf(height, dpi) <= LARGEST_CANVAS ? dpi : PRINT_DPI;
}

/** What to say when the crop has fewer pixels than the finished photo. */
export function tooSmall(doc: PhotoDocument, frame: Frame, output: Output): string | null {
  if (frame.height >= output.height * 0.97) return null;
  if (doc.unit === "px") return `Your photo gives ${Math.round(frame.height)} pixels of height here and ${output.height} are asked. It would look soft. Use the original from the camera, or take it from closer.`;
  const has = Math.round(frame.height / (doc.height / 25.4));
  return `Your photo gives ${has} dpi at this size and a print needs ${output.dpi}. It would look soft. Use the original from the camera, or take it from closer.`;
}
