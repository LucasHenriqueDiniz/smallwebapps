/** The whole job, from the original and its boxes to a file that was looked at. */
import type { PDFDocumentProxy } from "pdfjs-dist";
import { INPUT, OUTPUT } from "@/lib/qpdf/run";
import { checkResult } from "./check";
import { pagesOf, redactedName, type Mark } from "./marks";
import { readWords } from "./read";
import type { Expected } from "./draws";
import type { Picture } from "./rebuild";
import { showsAll, type Ops } from "./seen";
import { elsewhere, mentioning } from "./words";

export type Tools = {
  /** Runs qpdf on these files, named by `INPUT`, and gives back `OUTPUT`. */
  qpdf: (files: Blob[], args: string[]) => Promise<Uint8Array>;
  draw: (page: number, marks: Mark[]) => Promise<Picture>;
  open: (bytes: Uint8Array) => Promise<PDFDocumentProxy>;
  ops: Ops;
  onPage?: (done: number, of: number) => void;
};

export type Job = { source: Blob; pdf: PDFDocumentProxy; name: string; marks: readonly Mark[]; isEveryPage: boolean };

export async function redact({ source, pdf, name, marks, isEveryPage }: Job, { qpdf, draw, open, ops, onPage }: Tools) {
  const { terms, rest, blind } = await readWords(pdf, marks);
  // Read once by qpdf first: older versions of a changed file and things nothing points at end here.
  const clean = await qpdf([source], [INPUT(0), OUTPUT]);
  const { rebuild } = await import("./rebuild");
  const every = Array.from({ length: pdf.numPages }, (_, i) => i + 1);
  const built = await rebuild(clean, new Set(isEveryPage ? every : pagesOf(marks)), {
    draw: (page) => draw(page, marks.filter((mark) => mark.page === page)),
    mentions: mentioning(terms),
    async isAllShown(number: number, expected: Expected) {
      const page = await pdf.getPage(number);
      try {
        return await showsAll(page, ops, expected);
      } finally {
        page.cleanup();
      }
    },
    onPage,
  });
  const bytes = await qpdf([new Blob([built.bytes as BlobPart])], ["--object-streams=generate", "--remove-unreferenced-resources=yes", INPUT(0), OUTPUT]);
  // pdf.js takes the bytes it is given away with it.
  const result = await open(bytes.slice());
  try {
    await checkResult(result, built.pictured, pdf.numPages, ops);
  } finally {
    await result.loadingTask.destroy();
  }
  const fileName = redactedName(name);
  const inName = elsewhere(terms, [{ page: 0, text: fileName }]).map(({ term }) => term);
  return { bytes, fileName, pictured: built.pictured, forced: built.forced, covered: pagesOf(marks), found: elsewhere(terms, rest), inName, blind };
}

export type Redacted = Awaited<ReturnType<typeof redact>>;
