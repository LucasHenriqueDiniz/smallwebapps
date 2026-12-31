import { describe, expect, it } from "vitest";
import { closeUpAround, moveEdge, placeEdge } from "./piece";

const piece = { start: 2, end: 8 };

describe("moveEdge", () => {
  it("stops a handle a tenth short of the other", () => {
    expect(moveEdge(piece, "start", 20, 10)).toEqual({ start: 7.9, end: 8 });
    expect(moveEdge(piece, "end", 0, 10)).toEqual({ start: 2, end: 2.1 });
  });

  it("keeps both inside the recording", () => {
    expect(moveEdge(piece, "start", -3, 10).start).toBe(0);
    expect(moveEdge(piece, "end", 99, 10).end).toBe(10);
  });
});

describe("placeEdge", () => {
  it("sends the other mark to the far end when a written time passes it", () => {
    expect(placeEdge(piece, "start", 9, 10)).toEqual({ start: 9, end: 10 });
    expect(placeEdge(piece, "end", 1, 10)).toEqual({ start: 0, end: 1 });
  });

  it("holds a time past the end of the file to the end of the file", () => {
    expect(placeEdge(piece, "end", 3600, 10)).toEqual({ start: 2, end: 10 });
    expect(placeEdge(piece, "start", 3600, 10)).toEqual({ start: 9.9, end: 10 });
  });

  it("never leaves less than a tenth", () => {
    const { start, end } = placeEdge(piece, "end", 0, 10);
    expect(end - start).toBeCloseTo(0.1);
  });
});

describe("closeUpAround", () => {
  it("shows ten seconds around the mark, without running off either end", () => {
    expect(closeUpAround(1800, 3600)).toEqual({ from: 1795, to: 1805 });
    expect(closeUpAround(1, 3600)).toEqual({ from: 0, to: 10 });
    expect(closeUpAround(3599, 3600)).toEqual({ from: 3590, to: 3600 });
    expect(closeUpAround(3, 4)).toEqual({ from: 0, to: 4 });
  });
});
