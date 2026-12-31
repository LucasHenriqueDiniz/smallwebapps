import { describe, expect, it } from "vitest";
import { apply, homography, rectangle } from "./homography";
import type { Quad } from "./quad";

const seen: Quad = [{ x: 120, y: 80 }, { x: 900, y: 140 }, { x: 1010, y: 1300 }, { x: 60, y: 1180 }];

describe("the mapping from a flat page to the photo", () => {
  it("takes the corners to the corners, and back", () => {
    const flat = rectangle(600, 800);
    const [there, back] = [homography(flat, seen)!, homography(seen, flat)!];
    flat.forEach((corner, i) => {
      expect(apply(there, corner).x).toBeCloseTo(seen[i].x);
      expect(apply(there, corner).y).toBeCloseTo(seen[i].y);
    });
    for (const point of [{ x: 300, y: 400 }, { x: 17, y: 790 }]) {
      const round = apply(back, apply(there, point));
      expect(round.x).toBeCloseTo(point.x);
      expect(round.y).toBeCloseTo(point.y);
    }
  });

  it("keeps straight lines straight: the middle of the page is where the diagonals cross", () => {
    const middle = apply(homography(rectangle(100, 100), seen)!, { x: 50, y: 50 });
    for (const [a, b] of [[seen[0], seen[2]], [seen[1], seen[3]]]) {
      expect((b.x - a.x) * (middle.y - a.y) - (b.y - a.y) * (middle.x - a.x)).toBeCloseTo(0, 4);
    }
  });

  it("is nothing for corners in a line", () => {
    const flat: Quad = [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 3 }];
    expect(homography(rectangle(10, 10), flat)).toBeNull();
  });
});
