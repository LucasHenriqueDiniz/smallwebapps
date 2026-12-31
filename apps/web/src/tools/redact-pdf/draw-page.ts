/** Draws a page as it would print, paints its boxes black on the pixels and hands back a picture of that. */
import type { PDFDocumentProxy } from "pdfjs-dist";
import { renderPdfPage } from "@/lib/open-pdf";
import { undecodedImageMessage } from "@/lib/pdf-error";
import { pixelRect, type Mark } from "./marks";
import type { Picture } from "./rebuild";
import { scaleFor } from "./sharpness";

const JPEG_QUALITY = 0.9;
/** A PNG keeps letters sharp, and is kept while it costs little more than a JPEG. */
const PNG_WORTH = 1.3;

/** Said to the visitor as it is. */
export class CannotDraw extends Error {}

const encoded = (canvas: HTMLCanvasElement, type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, JPEG_QUALITY));

export async function drawPage(pdf: PDFDocumentProxy, number: number, marks: readonly Mark[]): Promise<Picture> {
  const { width, height } = (await pdf.getPage(number)).getViewport({ scale: 1 });
  const { canvas, viewport, missingImage } = await renderPdfPage(pdf, number, scaleFor(width, height), "print");
  try {
    if (missingImage) throw new CannotDraw(undecodedImageMessage([number]));
    const context = canvas.getContext("2d")!;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = "#000";
    for (const mark of marks) {
      const { x, y, w, h } = pixelRect(mark, viewport.width, viewport.height);
      context.fillRect(x, y, w, h);
    }
    // A canvas the browser gave up on stays empty and says nothing. A drawn page has no see-through corner.
    if (context.getImageData(canvas.width - 1, canvas.height - 1, 1, 1).data[3] !== 255) throw new CannotDraw(`Page ${number} is too large for this browser to draw.`);
    const [png, jpeg] = await Promise.all([encoded(canvas, "image/png"), encoded(canvas, "image/jpeg")]);
    if (!png || !jpeg) throw new CannotDraw(`Page ${number} is too large for this browser to draw.`);
    const isPng = png.size <= jpeg.size * PNG_WORTH;
    return { bytes: new Uint8Array(await (isPng ? png : jpeg).arrayBuffer()), type: isPng ? "png" : "jpeg", width, height };
  } finally {
    canvas.width = 0;
  }
}
