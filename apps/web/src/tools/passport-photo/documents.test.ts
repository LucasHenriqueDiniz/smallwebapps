import { describe, expect, it } from "vitest";
import { DOCUMENTS, headShare, otherDocument } from "./documents";
import { frameFor, onOutput } from "./geometry";
import { outputFor } from "./output";

/** A photo 3000 by 4000 with a head of 1200 pixels in the middle of it. */
const [top, chin] = [{ x: 1500, y: 900 }, { x: 1500, y: 2100 }];

const measured = DOCUMENTS.filter((doc) => doc.head);

describe("every document", () => {
  it("has its page, a size and one entry", () => {
    expect(new Set(DOCUMENTS.map((doc) => doc.id)).size).toBe(DOCUMENTS.length);
    expect(DOCUMENTS.every((doc) => doc.sources.length > 0 && doc.sources.every((url) => url.startsWith("https://")))).toBe(true);
    expect(DOCUMENTS.map((doc) => doc.country)).toContain("United States");
  });

  it.each(measured)("puts the head of $country $id within what is asked, in the pixels of the file", (doc) => {
    const frame = frameFor(top, chin, 0, doc.width / doc.height, headShare(doc));
    const output = outputFor(doc, frame);
    const head = onOutput(chin, frame, output.width, output.height).y - onOutput(top, frame, output.width, output.height).y;
    const inUnits = output.dpi ? (head / output.dpi) * 25.4 : head;
    expect(inUnits).toBeGreaterThanOrEqual(doc.head![0]);
    expect(inUnits).toBeLessThanOrEqual(doc.head![1]);
  });

  it("keeps the whole head inside the picture, with more room below than above", () => {
    for (const doc of DOCUMENTS) {
      const frame = frameFor(top, chin, 0, doc.width / doc.height, headShare(doc));
      const above = onOutput(top, frame, 100, 100).y;
      const below = 100 - onOutput(chin, frame, 100, 100).y;
      expect(above).toBeGreaterThan(1);
      expect(below).toBeGreaterThan(above);
    }
  });

  it("turns away the countries that refuse a photo made here", () => {
    expect(DOCUMENTS.filter((doc) => doc.refused).map((doc) => doc.id)).toEqual(["ca", "fr", "uk"]);
  });

  it("writes the sizes asked", () => {
    const sizes = Object.fromEntries(DOCUMENTS.map((doc) => {
      const { width, height, dpi } = outputFor(doc, frameFor(top, chin, 0, doc.width / doc.height, headShare(doc)));
      return [doc.id, [width, height, dpi]];
    }));
    expect(sizes.us).toEqual([600, 600, 300]);
    expect(sizes.au).toEqual([413, 531, 300]);
    expect(sizes.nl).toEqual([551, 709, 400]);
    expect(sizes.ca).toEqual([591, 827, 300]);
    expect(sizes.in).toEqual([630, 810, undefined]);
    // 1200 pixels of head in half the height: 2400 pixels, three by four.
    expect(sizes.nz).toEqual([1800, 2400, undefined]);
  });
});

describe("a size typed in", () => {
  it("takes millimetres and inches", () => {
    expect(otherDocument({ width: 40, height: 60, unit: "mm" })).toMatchObject({ width: 40, height: 60, size: "40 × 60 mm" });
    expect(otherDocument({ width: 2, height: 2, unit: "in" })).toMatchObject({ width: 50.8, height: 50.8 });
  });

  it("is nothing when no photo has it", () => {
    for (const side of [0, -3, 14, 201, NaN]) expect(otherDocument({ width: side, height: 45, unit: "mm" })).toBeNull();
  });
});
