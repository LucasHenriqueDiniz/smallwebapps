/**
 * A rectangle somebody put on a picture or a page. Every number is a share of the
 * page, from 0 to 1, so the same box fits the small copy on the screen and the
 * full-size one in the file.
 */
export type Box = { id: number; x: number; y: number; w: number; h: number };
export type Place = Omit<Box, "id">;
export type Point = { x: number; y: number };
/** The corner being pulled. */
export type Corner = "nw" | "se";

/** Smaller than this cannot be grabbed again. */
export const SMALLEST = 0.01;

const between = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Keeps the size and pushes the box back inside the page. A line of small text is thinner than anybody would draw it. */
export function inside<T extends Place>(box: T): T {
  const [w, h] = [Math.min(box.w, 1), Math.min(box.h, 1)];
  return { ...box, w, h, x: between(box.x, 0, 1 - w), y: between(box.y, 0, 1 - h) };
}

export const holds = ({ x, y, w, h }: Place, point: Point) => point.x >= x && point.x <= x + w && point.y >= y && point.y <= y + h;

/** The box under a point. Where two cross, the last of the list lies on top. */
export const topmost = <T extends Place>(boxes: readonly T[], point: Point) => [...boxes].reverse().find((box) => holds(box, point));

/** From where the press began to where it is, in any direction, cut at the edge of the page. */
export function drawn(from: Point, to: Point): Place {
  const [left, right] = [from.x, to.x].map((x) => between(x, 0, 1)).sort((a, b) => a - b);
  const [top, bottom] = [from.y, to.y].map((y) => between(y, 0, 1)).sort((a, b) => a - b);
  return { x: left, y: top, w: right - left, h: bottom - top };
}

/** A box of this size with the press in its middle. */
export const around = ({ x, y }: Point, w: number, h: number): Place => inside({ x: x - w / 2, y: y - h / 2, w, h });

export const moved = <T extends Place>(box: T, dx: number, dy: number): T => inside({ ...box, x: box.x + dx, y: box.y + dy });

/** Pulls one corner; the opposite one stays. With `keepsShape`, height follows width. */
export function resized<T extends Place>(box: T, corner: Corner, dx: number, dy: number, keepsShape = false): T {
  const sign = corner === "se" ? 1 : -1;
  const [right, bottom] = [box.x + box.w, box.y + box.h];
  const [roomX, roomY] = corner === "se" ? [1 - box.x, 1 - box.y] : [right, bottom];
  let w = between(box.w + sign * dx, SMALLEST, roomX);
  let h = between(box.h + sign * dy, SMALLEST, roomY);
  if (keepsShape) {
    const scale = Math.min(w / box.w, roomY / box.h);
    [w, h] = [box.w * scale, box.h * scale];
  }
  return corner === "se" ? { ...box, w, h } : { ...box, w, h, x: right - w, y: bottom - h };
}
