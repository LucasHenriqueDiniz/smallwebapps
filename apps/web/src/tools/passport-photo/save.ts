/** The files handed back: the one photo, or a sheet of it. Each returns what to tell the visitor. */
import { isLoadFailure, LOAD_FAILED } from "@/lib/load-failed";
import { saveFile } from "@/lib/save-file";
import { OTHER, type PhotoDocument } from "./documents";
import { drawCrop, drawSheet, photoJpeg, printJpeg } from "./draw";
import type { Frame } from "./geometry";
import { outputFor, pixelsOf, PRINT_DPI, sheetDpi } from "./output";
import type { PaperName, Sheet } from "./sheet";
import { sheetPdf } from "./sheet-pdf";

const file = (bytes: Uint8Array, name: string, type: string) => {
  saveFile(new File([bytes as BlobPart], name, { type }));
  return `Saved as ${name}.`;
};

const stem = (doc: PhotoDocument) => (doc.id === OTHER ? "photo" : `passport-photo-${doc.id}`);

export const saveProblem = (reason: unknown) =>
  isLoadFailure(reason) ? LOAD_FAILED : "The file could not be written. Try again. If it fails again, use a smaller photo.";

export async function savePhoto(picture: ImageBitmap, frame: Frame, doc: PhotoDocument): Promise<string> {
  const output = outputFor(doc, frame);
  const bytes = await photoJpeg(picture, frame, output);
  if (!bytes) return "No photo this sharp fits under the size they take. Use a smaller original.";
  const saved = file(bytes, `${stem(doc)}-${output.width}x${output.height}.jpg`, "image/jpeg");
  const least = output.kilobytes?.[0] ?? 0;
  return bytes.length < least * 1000 ? `${saved} It is under the ${least} KB they ask for, so use a photo with more detail.` : saved;
}

export async function saveSheet(kind: "pdf" | "jpg", picture: ImageBitmap, frame: Frame, doc: PhotoDocument, paper: PaperName, sheet: Sheet): Promise<string> {
  const wanted = doc.dpi ?? PRINT_DPI;
  // A PDF holds the one photo, so it keeps the resolution asked whatever the paper.
  const dpi = kind === "pdf" ? wanted : sheetDpi(sheet, wanted);
  const name = `${stem(doc)}-sheet-${paper}`;
  const photo = Object.assign(document.createElement("canvas"), { width: pixelsOf(doc.width, dpi), height: pixelsOf(doc.height, dpi) });
  const whole = document.createElement("canvas");
  try {
    drawCrop(photo, picture, frame);
    if (kind === "pdf") return file(await sheetPdf(await printJpeg(photo, dpi), sheet), `${name}.pdf`, "application/pdf");
    drawSheet(whole, photo, sheet, dpi / 25.4);
    return file(await printJpeg(whole, dpi), `${name}.jpg`, "image/jpeg");
  } finally {
    photo.width = whole.width = 0;
  }
}
