/** The whole job, from the original and its boxes to a file that was looked at. */
import type { PDFDocumentProxy } from "pdfjs-dist";
import { redactedName, type Mark } from "./marks";
import { readWords } from "./read";
import type { Picture } from "./rebuild";
import { elsewhere } from "./words";

export type Tools = {
  draw: (page: number, marks: Mark[]) => Promise<Picture>;
  onPage?: (done: number, of: number) => void;
};

/** `pdf` is the original: it is drawn and read, and none of its bytes go into the copy. */
export type Job = { pdf: PDFDocumentProxy; name: string; marks: readonly Mark[] };

export async function redact({ pdf, name, marks }: Job, { draw, onPage }: Tools) {
  const { terms, rest, cut, stray, blind } = await readWords(pdf, marks);
  const [{ rebuild }, { checkCopy }] = await Promise.all([import("./rebuild"), import("./check")]);
  const bytes = await rebuild(pdf.numPages, (page) => draw(page, marks.filter((mark) => mark.page === page)), onPage);
  await checkCopy(bytes, pdf.numPages);
  const fileName = redactedName(name);
  const inName = elsewhere(terms, [{ page: 0, text: fileName }]).map(({ term }) => term);
  return { bytes, fileName, found: elsewhere(terms, rest), inName, cut, stray, blind };
}

export type Redacted = Awaited<ReturnType<typeof redact>>;
