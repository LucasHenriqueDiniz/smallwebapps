/** PDFs made for the tests, the same job the page does run under node, and the search for a word in every form a file can hold it. */
import { createHash } from "node:crypto";
import createQpdf from "@neslinesli93/qpdf-wasm";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { decodePDFRawStream, PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import { FOLDER, INPUT, OUTPUT, run } from "@/lib/qpdf/run";
import type { Mark } from "./marks";
import type { Picture } from "./rebuild";
import { redact, type Job } from "./redact";

const wasmPath = new URL(import.meta.resolve("@neslinesli93/qpdf-wasm/dist/qpdf.wasm")).pathname;
type Writes = { writeFile: (path: string, bytes: Uint8Array) => void };

export async function qpdf(files: Blob[], args: string[]): Promise<Uint8Array> {
  const instance = await createQpdf({ locateFile: () => wasmPath });
  instance.FS.mkdir(FOLDER);
  for (const [i, file] of files.entries()) (instance.FS as typeof instance.FS & Writes).writeFile(INPUT(i), new Uint8Array(await file.arrayBuffer()));
  const out = run(instance, args);
  if (!out) throw new Error("qpdf failed");
  return out;
}

export const openPdf = (bytes: Uint8Array) => getDocument({ data: bytes, verbosity: 0 }).promise as unknown as Promise<PDFDocumentProxy>;

/** One gray pixel, standing for a drawn page: there is no canvas under node. */
export const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAAAAAA6fptVAAAACklEQVR4nGNoAAAAggCBd81ytgAAAABJRU5ErkJggg==", "base64");

/** A box over a whole page, or over the part given. */
export const mark = (page: number, place: Partial<Mark> = {}): Mark => ({ id: page, origin: page, page, x: 0, y: 0, w: 1, h: 1, ...place });

export async function redactBytes(bytes: Uint8Array, marks: Mark[], more: Partial<Job> = {}) {
  const pdf = await openPdf(bytes.slice());
  const drawn: number[] = [];
  const result = await redact({ pdf, name: "contract.pdf", marks, ...more }, {
    draw: async (page) => {
      drawn.push(page);
      return picture(pdf, page);
    },
  });
  await pdf.loadingTask.destroy();
  return { ...result, drawn };
}

export async function picture(pdf: PDFDocumentProxy, page: number): Promise<Picture> {
  const { width, height } = (await pdf.getPage(page)).getViewport({ scale: 1 });
  return { bytes: new Uint8Array(PIXEL), type: "png", width, height };
}

export async function textOf(bytes: Uint8Array, page: number): Promise<string> {
  const pdf = await openPdf(bytes.slice());
  const { items } = await (await pdf.getPage(page)).getTextContent();
  return items.map((item) => ("str" in item ? item.str : "")).join("");
}

const hex = (bytes: Buffer) => [bytes.toString("hex"), bytes.toString("hex").toUpperCase()];
const utf16 = (word: string) => Buffer.from(word, "utf16le").swap16();

/** What pdf.js reads of every page with its boxes opened wide, so text left outside what shows is read too. */
export async function readsAnywhere(bytes: Uint8Array): Promise<string> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const wide = [-20000, -20000, 20000, 20000];
  doc.getPages().forEach(({ node }) => ["MediaBox", "CropBox"].forEach((key) => node.set(PDFName.of(key), doc.context.obj(wide))));
  const opened = await doc.save();
  const pages = Array.from({ length: doc.getPageCount() }, (_, i) => textOf(opened, i + 1));
  return (await Promise.all(pages)).join("\n");
}

/** Unpacks every stream first, then looks for the word as text, as hex, and in the two-byte letters of titles and field values. */
export async function holds(bytes: Uint8Array, word: string): Promise<boolean> {
  const open = Buffer.from(await qpdf([new Blob([bytes as BlobPart])], ["--qdf", "--object-streams=disable", "--decode-level=generalized", INPUT(0), OUTPUT]));
  const plain = Buffer.from(word, "latin1");
  return [plain, ...hex(plain), utf16(word), ...hex(utf16(word))].some((form) => open.includes(form));
}

const digest = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

/** The pictures inside a file, by what is in them. */
export async function imagesIn(bytes: Uint8Array): Promise<string[]> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  return doc.context.enumerateIndirectObjects().flatMap(([, object]) =>
    object instanceof PDFRawStream && object.dict.lookup(PDFName.of("Subtype")) === PDFName.of("Image") ? [digest(decodePDFRawStream(object).decode())] : []);
}
export const imageDigest = digest;

export type Objects = (string | { dict: string; stream: string | Buffer })[];

const written = (body: Objects[number]) =>
  typeof body === "string" ? Buffer.from(body, "latin1") : Buffer.concat([Buffer.from(`<< ${body.dict} /Length ${Buffer.from(body.stream as string, "latin1").length} >>\nstream\n`, "latin1"), Buffer.from(body.stream as string, "latin1"), Buffer.from("\nendstream")]);

/** Writes numbered objects, starting at 1, with their table. Object 1 is the catalog. */
export function raw(objects: Objects, trailer = ""): Uint8Array {
  let file = Buffer.from("%PDF-1.7\n");
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(file.length);
    file = Buffer.concat([file, Buffer.from(`${i + 1} 0 obj\n`), written(body), Buffer.from("\nendobj\n")]);
  });
  const table = offsets.map((at) => `${String(at).padStart(10, "0")} 00000 n \n`).join("");
  return new Uint8Array(Buffer.concat([file, Buffer.from(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${table}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R ${trailer} >>\nstartxref\n${file.length}\n%%EOF\n`)]));
}

export const FONT = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";
export const says = (text: string, y = 700) => `BT /F1 14 Tf 50 ${y} Td (${text}) Tj ET`;
export const stream = (content: string, dict = "") => ({ dict, stream: content });
