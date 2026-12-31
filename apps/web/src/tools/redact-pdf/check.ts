/** Opens the finished file and looks, before anybody is given it. */
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";

export type Ops = { paintImageXObject: number; showText: number };

export class CheckFailed extends Error {}

const expect = (isSo: boolean, what: string) => {
  if (!isSo) throw new CheckFailed(what);
};

async function checkPicture(page: PDFPageProxy, ops: Ops) {
  const [{ items }, notes, drawn] = await Promise.all([page.getTextContent(), page.getAnnotations(), page.getOperatorList()]);
  const times = (wanted: number) => drawn.fnArray.filter((op) => op === wanted).length;
  expect(items.every((item) => !("str" in item) || item.str.trim() === ""), `text on page ${page.pageNumber}`);
  expect(times(ops.showText) === 0, `letters drawn on page ${page.pageNumber}`);
  expect(notes.length === 0, `a note on page ${page.pageNumber}`);
  expect(times(ops.paintImageXObject) === 1, `not one picture on page ${page.pageNumber}`);
}

async function checkDocument(pdf: PDFDocumentProxy) {
  const [attachments, outline, { info, metadata }, actions, fields, destinations] = await Promise.all([
    pdf.getAttachments(), pdf.getOutline(), pdf.getMetadata(), pdf.getJSActions(), pdf.getFieldObjects(), pdf.getDestinations(),
  ]);
  const said = info as Record<string, unknown>;
  expect(!attachments, "an attached file");
  expect(!outline, "an outline");
  expect(!metadata && ["Title", "Author", "Subject", "Keywords"].every((key) => !said[key]), "the document's title or author");
  expect(!actions && !fields, "a script or a form");
  expect(Object.keys(destinations ?? {}).length === 0, "a named place");
}

export async function checkResult(pdf: PDFDocumentProxy, pictured: readonly number[], pages: number, ops: Ops) {
  expect(pdf.numPages === pages, "a page is missing");
  await checkDocument(pdf);
  for (const number of pictured) {
    const page = await pdf.getPage(number);
    await checkPicture(page, ops);
    page.cleanup();
  }
}
