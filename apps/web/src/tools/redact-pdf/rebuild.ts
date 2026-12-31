/**
 * Builds a new PDF out of nothing but a picture of each page. The original is not
 * opened here, so none of it can come along.
 */
import { PDFDocument } from "pdf-lib";

/** A page drawn with its boxes painted on it. `width` and `height` are in points. */
export type Picture = { bytes: Uint8Array; type: "jpeg" | "png"; width: number; height: number };

export async function rebuild(pages: number, draw: (page: number) => Promise<Picture>, onPage?: (done: number, of: number) => void) {
  // Without this pdf-lib writes a producer and two dates of its own.
  const out = await PDFDocument.create({ updateMetadata: false });
  for (let number = 1; number <= pages; number++) {
    const { bytes, type, width, height } = await draw(number);
    const image = await (type === "jpeg" ? out.embedJpg(bytes) : out.embedPng(bytes));
    out.addPage([width, height]).drawImage(image, { x: 0, y: 0, width, height });
    // Written into the file now, which lets go of the pixels unpacked to do it.
    await image.embed();
    onPage?.(number, pages);
  }
  return out.save();
}
