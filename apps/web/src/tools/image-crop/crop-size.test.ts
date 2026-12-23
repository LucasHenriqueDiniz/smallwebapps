import { describe, expect, it } from "vitest";
import { heightFor, largestCrop, widthFor } from "./crop-size";

describe("largestCrop", () => {
  it.each([
    ["1:1 of a wide image", 1600, 900, 1, { width: 900, height: 900 }],
    ["4:3 of a wide image", 1600, 900, 4 / 3, { width: 1200, height: 900 }],
    ["16:9 of a 16:9 image", 1600, 900, 16 / 9, { width: 1600, height: 900 }],
    ["1:1 of a tall image", 900, 1600, 1, { width: 900, height: 900 }],
    ["16:9 of a tall image", 900, 1600, 16 / 9, { width: 900, height: 506 }],
  ])("gives %s", (_case, width, height, ratio, expected) => {
    expect(largestCrop(width, height, ratio)).toEqual(expected);
  });
});

describe("a side that follows the other", () => {
  it.each([[1080, 1920], [1000, 2000], [853, 1280]])("stays inside a %i x %i image when the preset's own height is typed", (width, height) => {
    for (const ratio of [1, 16 / 9, 4 / 3, 3 / 2]) {
      expect(widthFor(largestCrop(width, height, ratio).height, ratio)).toBeLessThanOrEqual(width);
    }
  });

  it("counts only the whole pixels that will be cropped", () => {
    expect(heightFor(100.5, 1)).toBe(100);
    expect(widthFor(100.9, 1)).toBe(100);
  });
});
