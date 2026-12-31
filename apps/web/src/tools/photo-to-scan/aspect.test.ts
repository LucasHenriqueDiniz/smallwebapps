import { describe, expect, it } from "vitest";
import { paperOf, proportion, snapped } from "./aspect";
import { sideLengths, type Quad } from "./quad";

const [WIDTH, HEIGHT] = [3000, 4000];

/** A sheet of this size in millimetres, tipped and turned, seen by a pinhole camera looking through the middle of the photo. */
function photographed(wide: number, high: number, { tip = 0, swing = 0, roll = 0, away = 450, focal = 3900 }): Quad {
  const [a, b, c] = [tip, swing, roll].map((degrees) => (degrees * Math.PI) / 180);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => {
    let [x, y, z] = [(sx * wide) / 2, (sy * high) / 2, 0];
    [x, y] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)];
    [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
    [x, z] = [x * Math.cos(b) + z * Math.sin(b), -x * Math.sin(b) + z * Math.cos(b)];
    return { x: WIDTH / 2 + (focal * x) / (z + away), y: HEIGHT / 2 + (focal * y) / (z + away) };
  }) as Quad;
}

const A4 = 210 / 297;

describe("the proportion of a sheet seen at an angle", () => {
  it.each([
    { tip: 30, swing: 20, roll: 5 },
    { tip: -35, swing: -10, roll: -12 },
    { tip: 15, swing: 35, roll: 25, focal: 2600, away: 380 },
  ])("is that of the sheet, from tip $tip and swing $swing", (view) => {
    const quad = photographed(210, 297, view);
    expect(proportion(quad, WIDTH, HEIGHT)).toBeCloseTo(A4, 3);
  });

  it("is not the average of the sides, which is off by more than the snap allows", () => {
    const [top, right, bottom, left] = sideLengths(photographed(210, 297, { tip: 30, swing: 20, roll: 5 }));
    expect(Math.abs((top + bottom) / (right + left) / A4 - 1)).toBeGreaterThan(0.035);
  });

  it("holds for a wide sheet and for a receipt", () => {
    expect(proportion(photographed(297, 210, { tip: 25, swing: 15 }), WIDTH, HEIGHT)).toBeCloseTo(297 / 210, 3);
    expect(proportion(photographed(80, 300, { tip: 25, swing: 10 }), WIDTH, HEIGHT)).toBeCloseTo(80 / 300, 3);
  });

  it("is that of the sides when the sheet faces the camera", () => {
    expect(proportion(photographed(210, 297, {}), WIDTH, HEIGHT)).toBeCloseTo(A4, 6);
    expect(proportion(photographed(210, 297, { roll: 8 }), WIDTH, HEIGHT)).toBeCloseTo(A4, 6);
  });

  it("stays close when it leans one way only, where the lens cannot be told", () => {
    expect(proportion(photographed(210, 297, { tip: 30, focal: 3400 }), WIDTH, HEIGHT) / A4).toBeGreaterThan(0.97);
    expect(proportion(photographed(210, 297, { tip: 30, focal: 3400 }), WIDTH, HEIGHT) / A4).toBeLessThan(1.03);
  });
});

describe("the paper it is taken for", () => {
  it("is A4 or Letter within a few percent, either way up", () => {
    expect([paperOf(A4), paperOf(1 / A4), paperOf(A4 * 1.02), paperOf(215.9 / 279.4), paperOf(0.5), paperOf(1)]).toEqual(["a4", "a4", "a4", "letter", null, null]);
    expect(snapped(0.72)).toBeCloseTo(A4);
    expect(snapped(1.38)).toBeCloseTo(1 / A4);
    expect(snapped(0.4)).toBe(0.4);
  });
});
