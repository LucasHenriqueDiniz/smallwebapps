/** The shapes of one path as pdf.js packs it: a number for each step, then its points. */
import { at, type Matrix, type Point } from "./geometry";

/** How many numbers follow each step: move, line, curve, quadratic curve, close. */
const NUMBERS = [2, 2, 6, 4, 0];
const MOVE = 0;

export function subpaths(data: ArrayLike<number> | null, matrix: Matrix): Point[][] {
  const shapes: Point[][] = [];
  for (let i = 0; data && i < data.length; ) {
    const step = data[i++];
    if (step === MOVE || shapes.length === 0) shapes.push([]);
    // The points that steer a curve are taken too: the curve lies within them.
    for (let end = i + (NUMBERS[step] ?? 0); i < end; i += 2) shapes[shapes.length - 1].push(at(matrix, data[i], data[i + 1]));
  }
  return shapes.filter((shape) => shape.length > 0);
}
