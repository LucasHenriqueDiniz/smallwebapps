import { describe, expect, it } from "vitest";
import { hasCopies, onEveryPage, pagesOf, pixelRect, redactedName, tally, type Mark } from "./marks";

const one: Mark = { id: 1, origin: 1, page: 2, x: 0.1, y: 0.2, w: 0.3, h: 0.05 };

describe("pixelRect", () => {
  it("rounds outward to whole pixels and stays on the page", () => {
    expect(pixelRect({ x: 0.1001, y: 0.2, w: 0.0001, h: 0.5 }, 1000, 1000)).toEqual({ x: 100, y: 200, w: 1, h: 500 });
    expect(pixelRect({ x: 0, y: 0.999, w: 1, h: 0.001 }, 1653.54, 2338.58)).toEqual({ x: 0, y: 2336, w: 1654, h: 3 });
  });

  it("never covers less than the share it was drawn at", () => {
    for (let i = 1; i < 200; i++) {
      const [x, w, width] = [i / 613, i / 977, 1654 + (i % 7) / 3];
      const rect = pixelRect({ x, y: x, w, h: w }, width, width);
      expect(rect.x).toBeLessThanOrEqual(x * width);
      expect(rect.x + rect.w).toBeGreaterThanOrEqual((x + w) * width);
    }
  });
});

describe("boxes", () => {
  it("go on every page once, and follow when asked again", () => {
    let id = 10;
    const all = onEveryPage([one], one, 3, () => ++id);
    expect(all.map(({ page }) => page)).toEqual([2, 1, 3]);
    expect(hasCopies(all, one)).toBe(true);
    const moved = { ...one, x: 0.5 };
    const again = onEveryPage(all.map((mark) => (mark.id === 1 ? moved : mark)), moved, 3, () => ++id);
    expect(again).toHaveLength(3);
    expect(again.every(({ x }) => x === 0.5)).toBe(true);
    expect(pagesOf(again)).toEqual([1, 2, 3]);
  });

  it("are counted in plain words", () => {
    expect([tally([one]), tally([one, { ...one, id: 2 }, { ...one, id: 3, page: 1 }])]).toEqual(["1 box on 1 page", "3 boxes on 2 pages"]);
  });

  it("name the copy after the file", () => {
    expect([redactedName("contract.PDF"), redactedName(".pdf")]).toEqual(["contract-redacted.pdf", "document-redacted.pdf"]);
  });
});
