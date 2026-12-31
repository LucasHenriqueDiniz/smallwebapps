import { describe, expect, it } from "vitest";
import { findCorners } from "./find-corners";
import { insetQuad, type Quad } from "./quad";
import { HIGH, picture, random, WIDE } from "./testing-pictures";

const sheet: Quad = [{ x: 74, y: 66 }, { x: 310, y: 88 }, { x: 330, y: 430 }, { x: 44, y: 412 }];

/** How far the farthest corner is from the true one, in pixels. */
const off = (found: Quad, truth: Quad) => Math.max(...found.map((corner, i) => Math.hypot(corner.x * WIDE - truth[i].x, corner.y * HIGH - truth[i].y)));

const grain = random(3);
const boards = Array.from({ length: WIDE }, (_, x) => 105 + 30 * Math.sin(x / 9) + 25 * (grain() - 0.5) + (x % 70 < 3 ? -40 : 0));

describe("finding the sheet", () => {
  it("finds it on a dark table", () => {
    const { quad, isSure } = findCorners(picture({ table: () => 55, sheet }));
    expect(isSure).toBe(true);
    expect(off(quad, sheet)).toBeLessThan(3);
  });

  it("finds it on wood with grain and noise", () => {
    const { quad, isSure } = findCorners(picture({ table: (x, y) => boards[x] + 12 * Math.sin(y / 40), sheet, noise: 14 }));
    expect(isSure).toBe(true);
    expect(off(quad, sheet)).toBeLessThan(4);
  });

  it("finds it on a light table with a shadow across both", () => {
    const shadow = (x: number, y: number) => (x + y < 330 ? 0.72 : 1) - y / 4000;
    const { quad, isSure } = findCorners(picture({ table: () => 196, sheet, light: shadow }));
    expect(isSure).toBe(true);
    expect(off(quad, sheet)).toBeLessThan(4);
  });

  it("asks when a corner is outside the photo", () => {
    const cut: Quad = [sheet[0], { x: 405, y: 80 }, sheet[2], sheet[3]];
    const { quad, isSure } = findCorners(picture({ table: () => 55, sheet: cut }));
    expect(isSure).toBe(false);
    expect(quad.every(({ x, y }) => x >= 0 && x <= 1 && y >= 0 && y <= 1)).toBe(true);
  });

  it.each([
    ["a picture over its lower half", (y: number) => y > 250, 45],
    ["a dark band across its top", (y: number) => y < 140, 40],
  ])("does not settle for half a sheet with %s", (_, where, tone) => {
    const { quad, isSure } = findCorners(picture({ table: () => 120, sheet, filled: { where, tone } }));
    expect(off(quad, sheet)).toBeLessThan(5);
    expect(isSure).toBe(false);
  });

  it.each([
    ["a plain table", () => 90],
    ["wood alone", (x: number, y: number) => boards[x] + 12 * Math.sin(y / 40)],
    ["a fade from corner to corner", (x: number, y: number) => 60 + (x + y) / 6],
  ])("answers that it is not sure on %s", (_, table) => {
    const found = findCorners(picture({ table, noise: 10 }));
    expect(found).toEqual({ quad: insetQuad(), isSure: false });
  });
});
