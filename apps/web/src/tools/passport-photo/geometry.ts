/**
 * The crop, worked out from two marks: the top of the head and the chin. The
 * photo is turned by `angle` (radians, clockwise on the screen) and the crop is
 * a rectangle of it, described in the photo's own pixels.
 */
export type Point = { x: number; y: number };
export type Frame = { cx: number; cy: number; width: number; height: number; angle: number };

/** Of the room left over above and below the head, this much goes above it. */
export const ROOM_ABOVE = 0.35;

export function turn({ x, y }: Point, angle: number): Point {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}

export function frameFor(top: Point, chin: Point, angle: number, shape: number, share: number): Frame {
  const [a, b] = [turn(top, angle), turn(chin, angle)];
  const height = Math.max(1, b.y - a.y) / share;
  const middle = turn({ x: (a.x + b.x) / 2, y: a.y - (1 - share) * ROOM_ABOVE * height + height / 2 }, -angle);
  return { cx: middle.x, cy: middle.y, width: height * shape, height, angle };
}

/** Where a point of the photo lands on a picture of the crop `outWidth` by `outHeight`. */
export function onOutput(point: Point, frame: Frame, outWidth: number, outHeight: number): Point {
  const scale = outHeight / frame.height;
  const { x, y } = turn({ x: point.x - frame.cx, y: point.y - frame.cy }, frame.angle);
  return { x: outWidth / 2 + x * scale, y: outHeight / 2 + y * scale };
}

/** Whether any corner of the crop falls off the photo, by more than a pixel of rounding. */
export function leavesPhoto({ cx, cy, width, height, angle }: Frame, photoWidth: number, photoHeight: number): boolean {
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].some(([sx, sy]) => {
    const corner = turn({ x: (sx * width) / 2, y: (sy * height) / 2 }, -angle);
    const [x, y] = [cx + corner.x, cy + corner.y];
    return x < -1 || y < -1 || x > photoWidth + 1 || y > photoHeight + 1;
  });
}
