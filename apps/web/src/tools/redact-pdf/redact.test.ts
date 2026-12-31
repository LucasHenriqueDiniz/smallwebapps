import { PDFDocument, StandardFonts } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { rebuild } from "./rebuild";
import { holds, imagesIn, mark, openPdf, picture, redactBytes, textOf } from "./test-files";

const SECRET = "482-11-9034";

/** Two pages: the secret on the first, an ordinary sentence on the second. */
async function letter(change: (doc: PDFDocument) => Promise<void> | void = () => {}) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  doc.addPage().drawText(`Account ${SECRET}`, { x: 50, y: 700, size: 14, font });
  doc.addPage().drawText("Nothing to hide here", { x: 50, y: 700, size: 14, font });
  await change(doc);
  return doc.save();
}

describe("the copy", () => {
  it("is a picture of every page and none of the original's words", async () => {
    const before = await letter();
    expect(await holds(before, SECRET)).toBe(true);
    const result = await redactBytes(before, [mark(1)]);
    expect(result.drawn).toEqual([1, 2]);
    expect(await holds(result.bytes, SECRET)).toBe(false);
    expect(await holds(result.bytes, "Nothing to hide")).toBe(false);
    expect([await textOf(result.bytes, 1), await textOf(result.bytes, 2)]).toEqual(["", ""]);
    expect(await imagesIn(result.bytes)).toHaveLength(2);
    expect(result).toMatchObject({ found: [], inName: [], cut: [], stray: [], blind: 0, fileName: "contract-redacted.pdf" });
  });

  it("puts each page in the file before the next is drawn", async () => {
    const pdf = await openPdf(await letter());
    const events: string[] = [];
    await rebuild(2, (page) => (events.push(`draw ${page}`), picture(pdf, page)), (done, of) => events.push(`${done} of ${of} in`));
    expect(events).toEqual(["draw 1", "1 of 2 in", "draw 2", "2 of 2 in"]);
  });
});

describe("the warning about what is still in sight", () => {
  it("says where the same word is on another page, also in the file name", async () => {
    const before = await letter((doc) => void doc.getPage(1).drawText("Ref 482-11-9034", { x: 50, y: 600, size: 12 }));
    const result = await redactBytes(before, [mark(1)], { name: "id 482-11-9034.pdf" });
    expect(result.found).toEqual([{ term: SECRET, pages: [2] }]);
    expect(result.inName).toEqual([SECRET]);
  });

  it("says so when the word is left elsewhere on the same page", async () => {
    const before = await letter((doc) => void doc.getPage(0).drawText(`Again ${SECRET}`, { x: 50, y: 200, size: 14 }));
    const result = await redactBytes(before, [mark(1, { y: 0, h: 0.3 })]);
    expect(result.found).toEqual([{ term: SECRET, pages: [1] }]);
  });

  it("looks elsewhere for what a covered form field showed", async () => {
    const before = await letter((doc) => {
      const field = doc.getForm().createTextField("id");
      field.setText("ZQ-55881");
      field.addToPage(doc.getPage(0), { x: 50, y: 300, width: 200, height: 24 });
      doc.getPage(1).drawText("Ref ZQ-55881", { x: 50, y: 300, size: 12 });
    });
    const result = await redactBytes(before, [mark(1, { y: 0.57, h: 0.06, x: 0.05, w: 0.4 })]);
    expect(result).toMatchObject({ found: [{ term: "ZQ-55881", pages: [2] }], blind: 0 });
  });

  it("names the word a box covers only in part, and its page", async () => {
    // "Nothing" starts 50 points in and is about 48 wide, 700 points up a page 842 tall.
    const result = await redactBytes(await letter(), [mark(2, { x: 0.05, w: 0.08, y: 0.15, h: 0.03 })]);
    expect(result.cut).toEqual([{ page: 2, words: ["Nothing"] }]);
  });

  it("puts the cut words of one page together", async () => {
    // Over the lower half of the letters of the whole line.
    const result = await redactBytes(await letter(), [mark(2, { y: 0.1637, h: 0.03 })]);
    expect(result.cut).toEqual([{ page: 2, words: ["Nothing", "hide", "here"] }]);
  });

  it("does not call a filled field half covered", async () => {
    const before = await letter((doc) => {
      const field = doc.getForm().createTextField("id");
      field.setText("ZQ-55881");
      field.addToPage(doc.getPage(0), { x: 50, y: 300, width: 200, height: 24 });
    });
    const result = await redactBytes(before, [mark(1, { y: 0.6, h: 0.06, x: 0.05, w: 0.17 })]);
    expect(result).toMatchObject({ cut: [], stray: [], blind: 0 });
  });

  it("tells apart a box beside the words from one on a page with no text at all", async () => {
    const before = await letter((doc) => void doc.addPage());
    const low = { y: 0.7, h: 0.1 };
    const result = await redactBytes(before, [mark(1, low), mark(1, { ...low, id: 4 }), mark(3, low)]);
    expect(result).toMatchObject({ stray: [{ page: 1, boxes: 2 }], blind: 1 });
  });
});
