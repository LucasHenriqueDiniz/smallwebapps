/** The sheet as a PDF in true measures. The photo goes in once and is drawn as many times as it fits. */
import type { Sheet } from "./sheet";

export const pointsOf = (millimetres: number) => (millimetres / 25.4) * 72;

export async function sheetPdf(photo: Uint8Array, sheet: Sheet): Promise<Uint8Array> {
  const { PDFDocument, PrintScaling, rgb } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  // Asks the print window to start at actual size.
  pdf.catalog.getOrCreateViewerPreferences().setPrintScaling(PrintScaling.None);
  const page = pdf.addPage([pointsOf(sheet.width), pointsOf(sheet.height)]);
  const image = await pdf.embedJpg(photo);
  // A PDF counts from the bottom, the sheet from the top.
  const up = (y: number) => pointsOf(sheet.height - y);
  for (const { x, y, width, height } of sheet.photos) {
    page.drawImage(image, { x: pointsOf(x), y: up(y + height), width: pointsOf(width), height: pointsOf(height) });
  }
  for (const { x1, y1, x2, y2 } of sheet.marks) {
    page.drawLine({ start: { x: pointsOf(x1), y: up(y1) }, end: { x: pointsOf(x2), y: up(y2) }, thickness: 0.4, color: rgb(0.3, 0.3, 0.3) });
  }
  return pdf.save();
}
