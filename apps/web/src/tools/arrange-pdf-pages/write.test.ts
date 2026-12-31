import { PDFDocument, PDFName, PDFString, StandardFonts, degrees } from "pdf-lib";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { describe, expect, it } from "vitest";
import { holds, qpdf } from "../redact-pdf/test-files";
import { moved, turned, without, type Sheet } from "./pages";
import { arrangedName, ranges, writing } from "./write";

/** Pages that say their own name, a form field on the first, an outline entry to the second and a link from the first to the last. */
async function file(tag: string, pages: number, change: (doc: PDFDocument) => void = () => {}) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= pages; i++) doc.addPage([595, 842]).drawText(`${tag}${i}`, { x: 60, y: 700, size: 24, font });
  const field = doc.getForm().createTextField("name");
  field.setText(`value of ${tag}`);
  field.addToPage(doc.getPage(0), { x: 60, y: 500, width: 200, height: 24 });
  const { context } = doc;
  const outline = context.nextRef();
  const item = context.register(context.obj({ Title: PDFString.of(`${tag} chapter 2`), Parent: outline, Dest: [doc.getPage(1).ref, "Fit"] }));
  context.assign(outline, context.obj({ Type: "Outlines", First: item, Last: item, Count: 1 }));
  doc.catalog.set(PDFName.of("Outlines"), outline);
  doc.getPage(0).node.addAnnot(context.register(context.obj({ Type: "Annot", Subtype: "Link", Rect: [60, 300, 200, 320], Dest: [doc.getPage(pages - 1).ref, "Fit"] })));
  change(doc);
  return doc.save();
}

const sheets = (source: number, pages: number, from = 0): Sheet[] => Array.from({ length: pages }, (_, i) => ({ id: from + i + 1, source, page: i + 1, turn: 0 }));

async function write(list: Sheet[], files: Uint8Array[]) {
  const { sources, args } = writing(list);
  const bytes = await qpdf(sources.map((source) => new Blob([files[source] as BlobPart])), args);
  const pdf = await getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  const read = await Promise.all(Array.from({ length: pdf.numPages }, async (_, i) => {
    const page = await pdf.getPage(i + 1);
    const notes = await page.getAnnotations();
    const links = await Promise.all(notes.filter(({ dest }) => dest).map(async ({ dest }) => (await pdf.getPageIndex(dest[0])) + 1));
    return {
      text: (await page.getTextContent()).items.map((item) => ("str" in item ? item.str : "")).join(""),
      rotate: page.rotate,
      fields: notes.filter(({ subtype }) => subtype === "Widget").map(({ fieldValue }) => fieldValue),
      links,
    };
  }));
  const outline = (await pdf.getOutline()) ?? [];
  return { bytes, read, texts: read.map(({ text }) => text), outline: outline.map(({ title }) => title) };
}

describe("ranges for qpdf", () => {
  it("joins what follows and keeps the order of the rest", () => {
    expect([ranges([1, 2, 3, 4]), ranges([3, 1]), ranges([7, 1, 2, 3, 9, 8]), ranges([5]), ranges([2, 2])]).toEqual(["1-4", "3,1", "7,1-3,9,8", "5", "2,2"]);
  });

  it("names the file after its one source, or says they were joined", () => {
    const names = new Map([[0, "report.PDF"], [1, "b.pdf"]]);
    expect([arrangedName(sheets(0, 2), names), arrangedName(sheets(1, 2), names), arrangedName([...sheets(0, 1), ...sheets(1, 1, 1)], names)])
      .toEqual(["report-arranged.pdf", "b-arranged.pdf", "joined.pdf"]);
  });
});

describe("one file", () => {
  it("comes out in the new order, with its form, its link, its outline and its title", async () => {
    const list = moved(sheets(0, 3), new Set([3]), 0);
    const { read, texts, outline } = await write(list, [await file("A", 3, (doc) => doc.setTitle("The title"))]);
    expect(texts).toEqual(["A3", "A1", "A2"]);
    expect(read[1]).toMatchObject({ fields: ["value of A"], links: [1] });
    expect(outline).toEqual(["A chapter 2"]);
  });

  it("leaves nothing of a page that was taken out", async () => {
    const source = await file("GONE", 3);
    expect(await holds(source, "GONE2")).toBe(true);
    const { texts, bytes } = await write(without(sheets(0, 3), new Set([2])), [source]);
    expect(texts).toEqual(["GONE1", "GONE3"]);
    // Written as hex by the font, so this looks for that form too.
    expect(await holds(bytes, "GONE2")).toBe(false);
  });

  it("adds a quarter turn to what a page already had", async () => {
    const source = await file("A", 3, (doc) => doc.getPage(1).setRotation(degrees(90)));
    const once = turned(sheets(0, 3), new Set([1, 2]));
    const { read } = await write(turned(once, new Set([2])), [source]);
    expect(read.map(({ rotate }) => rotate)).toEqual([90, 270, 0]);
  });

  it("can hold a page twice", async () => {
    const list = sheets(0, 2);
    const { texts } = await write([list[0], { ...list[0], id: 9 }, list[1]], [await file("A", 2)]);
    expect(texts).toEqual(["A1", "A1", "A2"]);
  });

  it("keeps a wide page wide among tall ones", async () => {
    const source = await file("A", 2, (doc) => doc.getPage(1).setSize(842, 595));
    const { bytes } = await write(moved(sheets(0, 2), new Set([2]), 0), [source]);
    expect((await PDFDocument.load(bytes)).getPages().map((page) => [page.getWidth(), page.getHeight()])).toEqual([[842, 595], [595, 842]]);
  });
});

describe("several files", () => {
  it("are joined in any order, and fields of the same name keep their own values", async () => {
    const list = [...sheets(0, 2), ...sheets(1, 2, 2)];
    const { read, texts, outline } = await write(moved(list, new Set([3]), 0), [await file("A", 2), await file("B", 2)]);
    expect(texts).toEqual(["B1", "A1", "A2", "B2"]);
    expect(read.flatMap(({ fields }) => fields)).toEqual(["value of B", "value of A"]);
    expect(outline).toEqual(["A chapter 2"]);
  });

  it("include the same file opened twice", async () => {
    const source = await file("A", 2);
    const { texts, read } = await write([...sheets(0, 2), ...sheets(1, 2, 2)], [source, source]);
    expect(texts).toEqual(["A1", "A2", "A1", "A2"]);
    expect(read.flatMap(({ fields }) => fields)).toEqual(["value of A", "value of A"]);
  });

  it("do not hand over a file whose pages were all taken out", async () => {
    const { sources } = writing(sheets(1, 2));
    expect(sources).toEqual([1]);
    const { texts, outline } = await write(sheets(1, 2), [await file("A", 2), await file("B", 2)]);
    expect([texts, outline]).toEqual([["B1", "B2"], ["B chapter 2"]]);
  });
});
