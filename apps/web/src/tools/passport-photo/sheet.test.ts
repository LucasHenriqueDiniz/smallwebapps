import { describe, expect, it } from "vitest";
import { DOCUMENTS } from "./documents";
import { layoutSheet, PAPERS, type PaperName, type Sheet } from "./sheet";

const sheets = DOCUMENTS.filter((doc) => doc.unit === "mm").flatMap((doc) =>
  (Object.keys(PAPERS) as PaperName[]).map((paper) => ({ id: doc.id, paper, sheet: layoutSheet(paper, doc), doc })),
);

const overlap = (a: { x: number; y: number; width: number; height: number }, b: typeof a) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** A mark is a line; a hair of width makes it a box to test against the photos. */
const boxOf = ({ x1, y1, x2, y2 }: Sheet["marks"][number]) => ({ x: Math.min(x1, x2) - 0.1, y: Math.min(y1, y2) - 0.1, width: Math.abs(x2 - x1) + 0.2, height: Math.abs(y2 - y1) + 0.2 });

describe("the sheet to print", () => {
  it("holds as many as fit", () => {
    const count = (paper: PaperName, width: number, height: number) => layoutSheet(paper, { width, height }).photos.length;
    expect(count("4x6", 35, 45)).toBe(8);
    expect(count("4x6", 50.8, 50.8)).toBe(2);
    expect(count("a4", 50.8, 50.8)).toBe(15);
    // Upright: 5 by 5, against 6 by 4 on its side.
    expect(count("letter", 35, 45)).toBe(25);
  });

  it("is turned on its side when more fit that way", () => {
    expect(layoutSheet("4x6", { width: 35, height: 45 })).toMatchObject({ width: 152.4, height: 101.6 });
  });

  it.each(sheets)("keeps $id on $paper apart, inside the edge and clear of the marks", ({ sheet, doc }) => {
    const margin = Math.min(sheet.width, sheet.height) < 150 ? 3 : 10;
    expect(sheet.photos.length).toBeGreaterThan(0);
    for (const [i, photo] of sheet.photos.entries()) {
      expect(photo).toMatchObject({ width: doc.width, height: doc.height });
      expect(Math.min(photo.x, photo.y)).toBeGreaterThanOrEqual(margin - 0.01);
      expect(photo.x + photo.width).toBeLessThanOrEqual(sheet.width - margin + 0.01);
      expect(photo.y + photo.height).toBeLessThanOrEqual(sheet.height - margin + 0.01);
      expect(sheet.photos.slice(i + 1).some((other) => overlap(photo, other))).toBe(false);
    }
    expect(sheet.marks.length).toBeGreaterThan(0);
    for (const mark of sheet.marks) {
      expect(sheet.photos.some((photo) => overlap(photo, boxOf(mark)))).toBe(false);
      expect(Math.min(mark.x1, mark.y1)).toBeGreaterThanOrEqual(0);
      expect(mark.x2).toBeLessThanOrEqual(sheet.width);
      expect(mark.y2).toBeLessThanOrEqual(sheet.height);
    }
  });

  it("is empty when the size does not fit at all", () => {
    expect(layoutSheet("4x6", { width: 150, height: 150 })).toMatchObject({ photos: [], marks: [] });
  });
});
