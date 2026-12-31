/** Whether each thing painted can be seen whole, or covers something painted before. */
import { around, contains, corners, isUpright, meets, overlap, times, type Point, type Rect } from "./geometry";
import type { Pen } from "./graphics";
import type { painted } from "./painted";
import { subpaths } from "./path";
import type { Ops } from "./seen";
import { placed, type Glyph } from "./text-state";

/** In points. Writers round, and a letter or a logo that touches the edge is all there. */
const SLACK = 1.5;
const UNIT: Rect = [0, 0, 1, 1];

type Canvas = ReturnType<typeof painted>;

const isWhollySeen = ({ now }: Pen, points: Point[]) => now.isUpright && points.every((point) => contains(now.clip, point, SLACK));

export function picture(pen: Pen, canvas: Canvas): boolean {
  const quad = corners(pen.now.matrix, UNIT);
  const sides = [[quad[0], quad[1]], [quad[1], quad[2]]].map(([[a, b], [c, d]]) => Math.hypot(c - a, d - b));
  canvas.picture(quad);
  return isWhollySeen(pen, quad) && pen.now.alpha > 0 && sides.every((side) => side >= 1);
}

/** Whether an upright rectangle of solid paint, filled just now, hides something. */
function covers(pen: Pen, canvas: Canvas, ops: Ops, paint: number, shapes: Point[][]): boolean {
  const { alpha, blend, isFaded, clip } = pen.now;
  const fills = [ops.fill, ops.eoFill, ops.fillStroke, ops.eoFillStroke, ops.closeFillStroke, ops.closeEOFillStroke];
  if (alpha !== 1 || blend !== "source-over" || isFaded || pen.isInMask() || !fills.includes(paint)) return false;
  return shapes.some((shape) => isUpright(shape) && canvas.wouldHide(overlap(clip, around(shape))));
}

export function path(pen: Pen, canvas: Canvas, ops: Ops, [paint, data]: unknown[]): boolean {
  const shapes = subpaths((data as [Float32Array | null])[0], pen.now.matrix);
  if (paint !== ops.endPath) {
    if (shapes.some((shape) => shape.length > 1 && !meets(pen.now.clip, around(shape), SLACK))) return false;
    if (covers(pen, canvas, ops, paint as number, shapes)) return false;
  }
  // A window set on this path takes effect once it is painted.
  if (pen.isClipping) pen.clipTo(shapes.flat(), shapes.length === 1);
  pen.isClipping = false;
  return true;
}

export function write(pen: Pen, canvas: Canvas, glyphs: (Glyph | number)[]): boolean {
  const { text, matrix } = pen.now;
  const { letters, after } = placed(text, glyphs);
  const isUnpainted = text.mode === 3 || text.mode === 7;
  pen.isClippedByText ||= text.mode >= 4;
  pen.now = { ...pen.now, text: after };
  const onPage = ([x, y]: Point) => times([1, 0, 0, 1, x, y], matrix).slice(4);
  return letters.every(({ box, low, high }) => {
    if (isUnpainted) canvas.hiddenLetter(onPage([(low[0] + high[0]) / 2, (low[1] + high[1]) / 2]));
    else canvas.letter(onPage(low), onPage(high));
    return !text.font?.vertical && text.size >= 0.5 && isWhollySeen(pen, box.map(onPage));
  });
}
