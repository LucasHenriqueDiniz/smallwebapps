import { PDFDocument, PDFName, StandardFonts, degrees, type PDFPage } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { openPdf } from "./test-files";
import { elsewhere, isCut, split, termsOf, wordsOf, type TextRun, type View } from "./words";

/** One line on a page turned, cropped or enlarged, read the way the page reads it. */
async function words(set: (page: PDFPage) => void) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([612, 792]);
  page.drawText("Name Jonathan Quimby ID 482-11-9034", { x: 100, y: 600, size: 20, font: await doc.embedFont(StandardFonts.Helvetica) });
  set(page);
  const loaded = await (await openPdf(await doc.save())).getPage(1);
  const view = loaded.getViewport({ scale: 1 }) as View;
  const { items } = await loaded.getTextContent();
  return { view, words: items.flatMap((item) => ("str" in item ? wordsOf(item as TextRun, view) : [])) };
}

describe("where a word is", () => {
  it.each([
    ["upright", 1, () => {}],
    ["turned a quarter", 1, (page: PDFPage) => page.setRotation(degrees(90))],
    ["upside down", 1, (page: PDFPage) => page.setRotation(degrees(180))],
    ["cropped from a corner that is not 0,0", 1, (page: PDFPage) => page.setCropBox(50, 300, 500, 400)],
    ["in larger units", 3, (page: PDFPage) => page.node.set(PDFName.of("UserUnit"), page.doc.context.obj(3))],
  ])("is right on a page %s", async (_, unit, set) => {
    const { words: read, view } = await words(set);
    const name = read.find(({ text }) => text === "Quimby")!;
    // A box drawn over the middle of the word, as the eye sees it, takes it and nothing far from it.
    const { x, y, w, h } = name.box;
    const [under] = split(read, [{ x: x + w * 0.4, y: y + h * 0.4, w: w * 0.2, h: h * 0.2 }]).under;
    expect(under.map(({ text }) => text)).toEqual(["Quimby"]);
    // Inside the page, and as tall as letters of 20 units are.
    expect(x).toBeGreaterThan(0);
    expect(x + w).toBeLessThan(1);
    expect(Math.min(w * view.width, h * view.height)).toBeCloseTo(16 * unit, 0);
  });
});

describe("a word left half covered", () => {
  const word = { text: "Zimmermann", line: 0, box: { x: 0.2, y: 0.4, w: 0.3, h: 0.02 } };
  const over = (x: number, y: number, w: number, h: number) => ({ x: word.box.x + x * word.box.w, y: word.box.y + y * word.box.h, w: w * word.box.w, h: h * word.box.h });

  it.each([
    ["under a box drawn tight around it", [over(0, 0, 1, 1)], false],
    ["half covered", [over(0, 0, 0.5, 1)], true],
    ["covered along the foot of its letters", [over(0, 0.5, 1, 1)], true],
    ["only touched by the box of the line above", [over(0, -0.9, 1, 1)], false],
    ["covered by two boxes together", [over(0, 0, 0.55, 1), over(0.5, 0, 0.5, 1)], false],
    ["covered but for its last letter", [over(0, 0, 0.9, 1)], false],
    ["not covered at all", [], false],
  ])("is right for a word %s", (_, marks, cut) => {
    expect(isCut(word, marks)).toBe(cut);
  });

  it.each([90, 180, 270])("is seen on a page turned %i degrees", async (angle) => {
    const { words: read } = await words((page) => page.setRotation(degrees(angle)));
    const { box } = read.find(({ text }) => text === "Quimby")!;
    const half = box.w >= box.h ? { ...box, w: box.w / 2 } : { ...box, h: box.h / 2 };
    expect([isCut({ text: "Quimby", line: 0, box }, [half]), isCut({ text: "Quimby", line: 0, box }, [box])]).toEqual([true, false]);
  });

  it.each(["St.", "of", "個人情報保護", "ひらがなです", "カタカナ", "สวัสดีครับ", "ສະບາຍດີ", "សួស្តីបង", "မင်္ဂလာပါ"])("says nothing of %s", (text) => {
    expect(isCut({ ...word, text }, [over(0, 0, 0.5, 1)])).toBe(false);
  });
});

describe("what is looked for elsewhere", () => {
  const word = (text: string, line = 0) => ({ text, line, box: { x: 0, y: 0, w: 0, h: 0 } });

  it("is each long word and the words of a line together, without the dots around them", () => {
    expect(termsOf([[word("Quimby,"), word("St."), word("(482"), word("11"), word("9034)")]]).map(({ flat }) => flat))
      .toEqual(["quimby,st.(482119034", "quimby", "9034"]);
    expect(termsOf([[word("48"), word("2-11-9034")]]).map(({ text }) => text)).toContain("48 2-11-9034");
  });

  it("is found without regard to spaces or capitals, numbers first and each thing once", () => {
    const terms = [{ text: "Quimby", flat: "quimby" }, { text: "482 11 9034", flat: "482119034" }, { text: "9034", flat: "9034" }];
    const pages = [{ page: 3, text: "QUIMBY 48211 9034" }, { page: 5, text: "nothing" }, { page: 7, text: "Jonathan Quimby" }];
    expect(elsewhere(terms, pages)).toEqual([{ term: "482 11 9034", pages: [3] }, { term: "Quimby", pages: [3, 7] }]);
  });
});
