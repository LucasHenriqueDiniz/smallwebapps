import { describe, expect, it } from "vitest";
import { flip, rotate, UPRIGHT, type Orientation } from "./orientation";

type Point = [x: number, y: number];

/** Where a point of the image, measured from its center, ends up on screen (y grows downwards). */
function onScreen({ rotation, flipH, flipV }: Orientation, [x, y]: Point): Point {
  const angle = (rotation * Math.PI) / 180;
  const [mirroredX, mirroredY] = [flipH ? -x : x, flipV ? -y : y];
  return [
    Math.round(mirroredX * Math.cos(angle) - mirroredY * Math.sin(angle)),
    Math.round(mirroredX * Math.sin(angle) + mirroredY * Math.cos(angle)),
  ];
}

const CORNER: Point = [3, 2];
const STATES = [0, 90, 180, 270, -90, 450].flatMap((degrees) => [
  rotate(UPRIGHT, degrees),
  rotate(flip(UPRIGHT, "horizontal"), degrees),
]);

describe("flip", () => {
  it.each(STATES)("mirrors what is on screen from %o", (state) => {
    const [x, y] = onScreen(state, CORNER);
    expect(onScreen(flip(state, "horizontal"), CORNER)).toEqual([-x, y]);
    expect(onScreen(flip(state, "vertical"), CORNER)).toEqual([x, -y]);
  });
});

describe("rotate", () => {
  it.each(STATES)("turns what is on screen a quarter clockwise from %o", (state) => {
    const [x, y] = onScreen(state, CORNER);
    expect(onScreen(rotate(state, 90), CORNER)).toEqual([-y, x]);
  });
});
