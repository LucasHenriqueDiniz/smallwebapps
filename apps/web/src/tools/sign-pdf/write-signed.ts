import type { PDFDocumentProxy } from "pdfjs-dist";
import type { PDFDocument } from "pdf-lib";
import type { Box } from "@/components/tools/boxes/box";
import { drawingOn } from "./place";

/** A stamp put on a page. The same stamp can be on many. */
export type Placed = Box & {
  page: number;
  stamp: number;
  /** The one it was copied from to every page, or itself. */
  origin: number;
};

/** `pngOf` gives the picture of a stamp. The pages are read from `pdf`, the same document on the screen. */
export async function writeSigned(doc: PDFDocument, pdf: PDFDocumentProxy, placed: readonly Placed[], pngOf: (stamp: number) => Promise<ArrayBuffer | Uint8Array>): Promise<Uint8Array> {
  const { degrees } = await import("pdf-lib");
  const used = [...new Set(placed.map(({ stamp }) => stamp))];
  // Once in the file, however many pages show it.
  const images = new Map(await Promise.all(used.map(async (stamp) => [stamp, await doc.embedPng(await pngOf(stamp))] as const)));
  for (const { page, stamp, x, y, w, h } of placed) {
    const viewport = (await pdf.getPage(page)).getViewport({ scale: 1 });
    const { rotation, ...where } = drawingOn({ width: viewport.width, height: viewport.height, convertToPdfPoint: (...point) => viewport.convertToPdfPoint(...point) }, { x, y, w, h });
    doc.getPage(page - 1).drawImage(images.get(stamp)!, { ...where, rotate: degrees(rotation) });
  }
  return doc.save();
}

/** pdf-lib is stricter than what shows the pages. qpdf puts a broken table back in order. */
export async function openToWrite(source: Blob): Promise<PDFDocument> {
  const { PDFDocument } = await import("pdf-lib");
  const load = async (bytes: ArrayBuffer | Uint8Array) => PDFDocument.load(bytes, { updateMetadata: false });
  try {
    return await load(await source.arrayBuffer());
  } catch (reason) {
    const { unlockPdf } = await import("@/lib/qpdf");
    const mended = await unlockPdf(source, "");
    if (mended.state !== "open") throw reason;
    return load(mended.bytes);
  }
}
