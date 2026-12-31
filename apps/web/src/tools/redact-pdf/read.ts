/** What pdf.js reads of the original: the words under the boxes, and everything left to see. */
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import type { Mark } from "./marks";
import { cutOf, split, termsOf, wordsOf, type CutPage, type Term, type TextRun, type View, type Word } from "./words";

async function wordsOn(page: PDFPageProxy, view: View): Promise<Word[]> {
  const { items } = await page.getTextContent();
  return items.flatMap((item) => ("str" in item ? wordsOf(item as TextRun, view) : []));
}

/** What a filled field or a note written on the page shows. None of it is in the page's text, and all of it is drawn. */
async function notesOn(page: PDFPageProxy, view: View): Promise<Word[]> {
  const notes = await page.getAnnotations({ intent: "print" });
  return notes.flatMap(({ subtype, rect, fieldValue, contentsObj }, i) => {
    const said: string = subtype === "Widget" ? [fieldValue].flat().join(" ") : subtype === "FreeText" ? (contentsObj?.str ?? "") : "";
    const [[x1, y1], [x2, y2]] = [view.convertToViewportPoint(rect[0], rect[1]), view.convertToViewportPoint(rect[2], rect[3])];
    const box = { x: Math.min(x1, x2) / view.width, y: Math.min(y1, y2) / view.height, w: Math.abs(x2 - x1) / view.width, h: Math.abs(y2 - y1) / view.height };
    // A field is read as a line of its own.
    return said.split(/\s+/).filter(Boolean).map((text) => ({ text, box, line: -1 - i }));
  });
}

/** `rest` is, page by page, what stays in plain sight: a covered page without what its boxes touch. */
export async function readWords(pdf: PDFDocumentProxy, marks: readonly Mark[]) {
  const terms = new Map<string, Term>();
  const rest: { page: number; text: string }[] = [];
  const cut: CutPage[] = [];
  /** Boxes with no words under them on a page that has text, and the count of those on pages with none, such as a scan. */
  const stray: { page: number; boxes: number }[] = [];
  let blind = 0;
  for (let number = 1; number <= pdf.numPages; number++) {
    const page = await pdf.getPage(number);
    const view = page.getViewport({ scale: 1 }) as View;
    const printed = await wordsOn(page, view);
    const words = [...printed, ...(await notesOn(page, view))];
    const boxes = marks.filter((mark) => mark.page === number);
    const { under, rest: left } = split(words, boxes);
    const bare = under.filter((found) => found.length === 0).length;
    // A scan with a field filled in over it is still a scan.
    if (printed.length === 0) blind += bare;
    else if (bare > 0) stray.push({ page: number, boxes: bare });
    // Only the page's own text: a field or a note has no place for each of its words.
    const halves = cutOf(printed, boxes);
    if (halves.length > 0) cut.push({ page: number, words: halves });
    termsOf(under).forEach((term) => terms.set(term.flat, term));
    rest.push({ page: number, text: left.map(({ text }) => text).join("") });
  }
  return { terms: [...terms.values()], rest, cut, stray, blind };
}
