import type { PDFDocumentProxy } from "pdfjs-dist";
import { holdsText } from "@/lib/find-bytes";
import { openPdf } from "@/lib/open-pdf";
import type { unusablePdf } from "@/lib/pdf-error";
import { isEncrypted, isPdf, unlockPdf } from "@/lib/qpdf";
import type { Shape } from "./place";

export type OpenDocument = {
  name: string;
  /** The file, or the copy of it without its password. */
  source: Blob;
  pdf: PDFDocumentProxy;
  shape: Shape;
  wasLocked: boolean;
  /** Somebody signed it with a certificate, and any change breaks that. */
  hasCertificate: boolean;
};

/** Rejects only when a library did not load. What is wrong with the file comes back as a word. */
export async function openDocument(file: File, password: string): Promise<OpenDocument | "locked" | keyof typeof unusablePdf> {
  const read = await file.arrayBuffer().then((buffer) => new Uint8Array(buffer), () => null);
  if (!read) return "unreadable";
  if (!isPdf(read)) return "not-a-pdf";
  const wasLocked = isEncrypted(read);
  const hasCertificate = holdsText(read, "/ByteRange");
  let bytes: Uint8Array = read;
  let source: Blob = file;
  if (wasLocked) {
    const result = await unlockPdf(file, password);
    if (result.state !== "open") return result.state;
    bytes = result.bytes;
    source = new Blob([bytes as BlobPart], { type: "application/pdf" });
  }
  await import("pdfjs-dist");
  try {
    const pdf = await openPdf(bytes);
    const { width, height } = (await pdf.getPage(1)).getViewport({ scale: 1 });
    return { name: file.name, source, pdf, shape: width / height, wasLocked, hasCertificate };
  } catch {
    return "damaged";
  }
}
