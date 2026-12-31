/** How much the instructions of a page ask to draw, to know whether pdf.js got to all of it. */
import { PDFName, PDFRawStream, type PDFDict } from "pdf-lib";
import { operations } from "./content";
import { decoded, dictIn, isDrawing } from "./resources";

export type Expected = { images: number; texts: number };

const DEEPEST = 8;
const WRITES = new Set(["Tj", "TJ", "'", '"']);

export function drawsIn(resources: PDFDict, content: Uint8Array, found: Expected = { images: 0, texts: 0 }, depth = 0): Expected {
  for (const { op, args } of operations(content)) {
    if (WRITES.has(op)) found.texts++;
    // The word before the bytes of a picture written among the instructions.
    else if (op === "ID") found.images++;
    else if (op === "Do") {
      const value = dictIn(resources, "XObject")?.lookup(PDFName.of(String(args[args.length - 1]).slice(1)));
      if (!(value instanceof PDFRawStream)) continue;
      if (!isDrawing(value)) found.images++;
      else if (depth < DEEPEST) drawsIn(dictIn(value.dict, "Resources") ?? resources, decoded(value), found, depth + 1);
    }
  }
  return found;
}
