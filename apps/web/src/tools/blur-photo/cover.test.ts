import { describe, expect, it } from "vitest";
import { areaOf, averages, squaresFor } from "./cover";

/** A picture from rows of colors, one letter a pixel. */
const COLORS: Record<string, number[]> = { w: [255, 255, 255, 255], b: [0, 0, 0, 255], r: [255, 0, 0, 255], ".": [0, 0, 0, 0] };
const picture = (...rows: string[]) => ({ width: rows[0].length, height: rows.length, data: new Uint8ClampedArray(rows.flatMap((row) => [...row].flatMap((letter) => COLORS[letter]))) });

describe("the pixels a box covers", () => {
  it("never leaves out one the box only touches", () => {
    expect(areaOf({ x: 0.101, y: 0.25, w: 0.2, h: 0.5 }, 100, 10)).toEqual({ left: 10, top: 2, width: 21, height: 6 });
  });

  it("stays inside the picture", () => {
    expect(areaOf({ x: 0.5, y: 0, w: 0.5, h: 1 }, 101, 33)).toEqual({ left: 50, top: 0, width: 51, height: 33 });
  });
});

describe("the squares it turns into", () => {
  it("are about as tall as they are wide", () => {
    expect(squaresFor({ left: 0, top: 0, width: 800, height: 200 }, 8)).toEqual([8, 2]);
    expect(squaresFor({ left: 0, top: 0, width: 5, height: 900 }, 6)).toEqual([1, 6]);
  });

  it("never get so small that they are the picture again", () => {
    expect(squaresFor({ left: 0, top: 0, width: 16, height: 16 }, 16)).toEqual([2, 2]);
    expect(squaresFor({ left: 0, top: 0, width: 5, height: 5 }, 16)).toEqual([1, 1]);
  });

  it("hold the average of what was there and nothing finer", () => {
    expect([...averages(picture("wbww", "bwww"), 2, 1)]).toEqual([128, 128, 128, 255, 255, 255, 255, 255]);
  });

  it("do not let see-through pixels darken the color", () => {
    expect([...averages(picture("r..."), 1, 1)]).toEqual([255, 0, 0, 64]);
  });
});
