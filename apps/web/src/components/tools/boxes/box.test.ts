import { describe, expect, it } from "vitest";
import { around, drawn, inside, moved, resized, SMALLEST, topmost } from "./box";

const box = { id: 1, x: 0.2, y: 0.2, w: 0.4, h: 0.2 };
const round = (place: object) => Object.fromEntries(Object.entries(place).map(([key, value]) => [key, Math.round(value * 1000) / 1000]));

describe("a box on a page", () => {
  it("is the same drawn up and left as down and right", () => {
    const place = drawn({ x: 0.1, y: 0.2 }, { x: 0.5, y: 0.9 });
    expect(drawn({ x: 0.5, y: 0.9 }, { x: 0.1, y: 0.2 })).toEqual(place);
    expect(round(place)).toEqual({ x: 0.1, y: 0.2, w: 0.4, h: 0.7 });
  });

  it("stops at the edge when the pointer leaves the page", () => {
    expect(round(drawn({ x: 0.9, y: 0.9 }, { x: 1.4, y: -3 }))).toEqual({ x: 0.9, y: 0, w: 0.1, h: 0.9 });
  });

  it("keeps its size when it is pushed against a side", () => {
    expect(round(moved(box, 5, -5))).toEqual({ id: 1, x: 0.6, y: 0, w: 0.4, h: 0.2 });
    expect(round(around({ x: 0, y: 1 }, 0.2, 0.1))).toEqual({ x: 0, y: 0.9, w: 0.2, h: 0.1 });
  });

  it("holds the opposite corner while one is pulled", () => {
    expect(round(resized(box, "se", 0.1, 0.1))).toEqual({ id: 1, x: 0.2, y: 0.2, w: 0.5, h: 0.3 });
    expect(round(resized(box, "nw", 0.1, 0.1))).toEqual({ id: 1, x: 0.3, y: 0.3, w: 0.3, h: 0.1 });
  });

  it("never turns inside out", () => {
    const small = resized(box, "nw", 3, 3);
    expect([small.w, small.h]).toEqual([SMALLEST, SMALLEST]);
    expect(small.x + small.w).toBeCloseTo(0.6);
  });

  it("keeps the shape of a signature, even against the bottom", () => {
    const signature = { id: 2, x: 0.1, y: 0.8, w: 0.3, h: 0.1 };
    expect(round(resized(signature, "se", 0.3, 0, true))).toEqual({ id: 2, x: 0.1, y: 0.8, w: 0.6, h: 0.2 });
    expect(round(resized(signature, "se", 0.9, 0, true))).toEqual({ id: 2, x: 0.1, y: 0.8, w: 0.6, h: 0.2 });
  });

  it("does not stretch a thin line of text when it is moved", () => {
    expect(moved({ id: 3, x: 0.1, y: 0.1, w: 0.7, h: 0.007 }, 0.1, 0).h).toBe(0.007);
  });

  it("finds the one on top where two cross, and none beside them", () => {
    const over = { id: 2, x: 0.5, y: 0.3, w: 0.3, h: 0.2 };
    expect([topmost([box, over], { x: 0.55, y: 0.35 }), topmost([over, box], { x: 0.55, y: 0.35 })]).toEqual([over, box]);
    expect([topmost([box, over], { x: 0.3, y: 0.25 }), topmost([box, over], { x: 0.9, y: 0.9 })]).toEqual([box, undefined]);
  });

  it("fits a box larger than the page into it", () => {
    expect(inside({ x: 0.5, y: 0.5, w: 2, h: 3 })).toEqual({ x: 0, y: 0, w: 1, h: 1 });
  });
});
