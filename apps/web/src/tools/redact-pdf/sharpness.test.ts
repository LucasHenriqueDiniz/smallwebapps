import { describe, expect, it } from "vitest";
import { scaleFor } from "./sharpness";

const dpi = (width: number, height: number) => Math.round(scaleFor(width, height) * 72);

describe("how sharp a page is drawn", () => {
  it("is 200 dots an inch for a sheet and 300 for a small one", () => {
    expect([dpi(595, 842), dpi(612, 792), dpi(420, 595), dpi(298, 420)]).toEqual([200, 200, 300, 300]);
  });

  it("stays within what an iPhone can draw, for a long receipt or a poster", () => {
    for (const [width, height] of [[612, 20_000], [3000, 3000], [200, 14_400]]) {
      const scale = scaleFor(width, height);
      expect(Math.ceil(width * scale - 1) * Math.ceil(height * scale - 1)).toBeLessThanOrEqual(16_777_216);
      expect(Math.max(width, height) * scale).toBeLessThanOrEqual(16_384);
    }
  });
});
