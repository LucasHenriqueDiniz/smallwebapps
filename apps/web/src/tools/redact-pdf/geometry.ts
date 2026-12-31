/** Points, rectangles and the transforms between them, in the page's own units. */
export type Rect = [left: number, bottom: number, right: number, top: number];
export type Matrix = number[];
export type Point = number[];

export const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

/** `first`, then `then`. */
export const times = ([a, b, c, d, e, f]: Matrix, [g, h, i, j, k, l]: Matrix): Matrix =>
  [a * g + b * i, a * h + b * j, c * g + d * i, c * h + d * j, e * g + f * i + k, e * h + f * j + l];
export const at = ([a, b, c, d, e, f]: Matrix, x: number, y: number): Point => [a * x + c * y + e, b * x + d * y + f];

/** The corners of a rectangle after a transform, going round it. */
export const corners = (matrix: Matrix, [left, bottom, right, top]: Rect): Point[] =>
  [at(matrix, left, bottom), at(matrix, right, bottom), at(matrix, right, top), at(matrix, left, top)];

export function around(points: readonly Point[]): Rect {
  let [left, bottom, right, top] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of points) [left, bottom, right, top] = [Math.min(left, x), Math.min(bottom, y), Math.max(right, x), Math.max(top, y)];
  return [left, bottom, right, top];
}

export const overlap = (a: Rect, b: Rect): Rect => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
const isEmpty = ([left, bottom, right, top]: Rect) => left > right || bottom > top;

export const contains = (outer: Rect, [x, y]: Point, slack = 0) => x >= outer[0] - slack && y >= outer[1] - slack && x <= outer[2] + slack && y <= outer[3] + slack;

/** Whether any of `inner` can be seen through `outer`. */
export const meets = (outer: Rect, inner: Rect, slack: number) =>
  !isEmpty(outer) && inner[0] <= outer[2] + slack && inner[2] >= outer[0] - slack && inner[1] <= outer[3] + slack && inner[3] >= outer[1] - slack;

/** A rectangle with its sides along the axes: every side changes one of the two numbers only. */
export function isUpright(points: readonly Point[]): boolean {
  const [left, bottom, right, top] = around(points);
  const isNear = (a: number, b: number) => Math.abs(a - b) < 0.01;
  return points.every(([x, y], i) => {
    const [nextX, nextY] = points[(i + 1) % points.length];
    return (isNear(x, left) || isNear(x, right)) && (isNear(y, bottom) || isNear(y, top)) && (isNear(x, nextX) || isNear(y, nextY));
  });
}
