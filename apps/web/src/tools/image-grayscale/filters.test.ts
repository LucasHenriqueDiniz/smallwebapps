import { describe, expect, it } from "vitest";
import { applyFilter, type Filter } from "./filters";

const filtered = (filter: Filter, ...pixel: number[]) => {
  const pixels = new Uint8ClampedArray(pixel);
  applyFilter(pixels, filter);
  return Array.from(pixels);
};

describe("applyFilter", () => {
  it.each<[Filter, number[], number[]]>([
    ["none", [252, 0, 3, 255], [252, 0, 3, 255]],
    ["grayscale", [252, 0, 3, 255], [54, 54, 54, 255]],
    ["sepia", [100, 50, 20, 255], [82, 73, 57, 255]],
    ["invert", [252, 0, 3, 255], [3, 255, 252, 255]],
    ["contrast", [200, 128, 50, 255], [255, 128, 0, 255]],
  ])("%s turns %j into %j", (filter, pixel, expected) => {
    expect(filtered(filter, ...pixel)).toEqual(expected);
  });

  it("reaches every pixel and leaves transparency alone", () => {
    expect(filtered("invert", 0, 0, 0, 0, 255, 255, 255, 128)).toEqual([255, 255, 255, 0, 0, 0, 0, 128]);
  });
});
