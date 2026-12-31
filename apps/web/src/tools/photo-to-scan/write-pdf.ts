/** One PDF of the finished pages. */
import { paperFor, placeOn, pointsOf, type PaperChoice } from "./page-size";

/** A page as it goes in: a JPEG, or one bit a pixel for black and white. */
export type ScanPage = { width: number; height: number; ratio: number } & ({ jpeg: Uint8Array } | { bits: Uint8Array });

export async function writePdf(pages: AsyncIterable<ScanPage> | Iterable<ScanPage>, choice: PaperChoice): Promise<Uint8Array> {
  const { PDFDocument, concatTransformationMatrix, drawObject, popGraphicsState, pushGraphicsState } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  for await (const scan of pages) {
    const paper = paperFor(scan.ratio, choice);
    const spot = placeOn(paper, scan.ratio);
    const page = pdf.addPage([pointsOf(paper.width), pointsOf(paper.height)]);
    const box = { x: pointsOf(spot.x), y: pointsOf(paper.height - spot.y - spot.height), width: pointsOf(spot.width), height: pointsOf(spot.height) };
    if ("jpeg" in scan) {
      page.drawImage(await pdf.embedJpg(scan.jpeg), box);
      continue;
    }
    // pdf-lib turns every PNG into colour; a picture of one bit is written by hand.
    const image = pdf.context.register(pdf.context.flateStream(scan.bits, { Type: "XObject", Subtype: "Image", Width: scan.width, Height: scan.height, ColorSpace: "DeviceGray", BitsPerComponent: 1 }));
    const name = page.node.newXObject("Scan", image);
    page.pushOperators(pushGraphicsState(), concatTransformationMatrix(box.width, 0, 0, box.height, box.x, box.y), drawObject(name), popGraphicsState());
  }
  return pdf.save();
}
