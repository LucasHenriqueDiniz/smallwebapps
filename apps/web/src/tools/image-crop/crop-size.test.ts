import { describe, expect, it } from "vitest";
import { largestCrop } from "./crop-size";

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
