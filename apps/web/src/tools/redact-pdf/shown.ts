/**
 * Whether a page shows the whole of the pictures it shares with a covered page.
 * A long image cut over two pages, or a double scan split in two, is one picture
 * of which each page shows a part: kept, it would carry the covered part along.
 */
import { PDFArray, PDFDict, PDFName, PDFNumber, PDFRawStream, PDFRef } from "pdf-lib";
import { operations } from "./content";
import { decoded, dictIn, isDrawing } from "./resources";

export type Rect = [left: number, bottom: number, right: number, top: number];
type Matrix = number[];
type State = { matrix: Matrix; clip: Rect };

/** In points. Writers round, and a logo that touches the edge is all there. */
const SLACK = 1;
const DEEPEST = 8;
const PAINTS = new Set(["S", "s", "f", "F", "f*", "B", "B*", "b", "b*", "n"]);

const times = ([a, b, c, d, e, f]: Matrix, [g, h, i, j, k, l]: Matrix): Matrix =>
  [a * g + b * i, a * h + b * j, c * g + d * i, c * h + d * j, e * g + f * i + k, e * h + f * j + l];
const around = (points: number[][]): Rect => {
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};
const at = ([a, b, c, d, e, f]: Matrix, x: number, y: number) => [a * x + c * y + e, b * x + d * y + f];
const placed = (matrix: Matrix, [left, bottom, right, top]: Rect) => around([at(matrix, left, bottom), at(matrix, right, bottom), at(matrix, left, top), at(matrix, right, top)]);
export const overlap = (a: Rect, b: Rect): Rect => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
export const holds = (outer: Rect, inner: Rect) =>
  inner[0] >= outer[0] - SLACK && inner[1] >= outer[1] - SLACK && inner[2] <= outer[2] + SLACK && inner[3] <= outer[3] + SLACK;

const numbers = (dict: PDFDict, key: string): number[] | undefined => {
  const value = dict.lookup(PDFName.of(key));
  return value instanceof PDFArray ? value.asArray().map((one) => (dict.context.lookup(one) as PDFNumber).asNumber()) : undefined;
};

export function showsAll(resources: PDFDict, content: Uint8Array, page: Rect, shared: ReadonlySet<PDFRef>): boolean {
  const seen = new Set<PDFRef>();
  let isCut = false;

  function walk(own: PDFDict, bytes: Uint8Array, start: State, depth: number) {
    const stack: State[] = [];
    let state = start;
    let path: number[][] = [];
    let isClipping = false;
    for (const { op, args } of operations(bytes)) {
      const values = args as number[];
      if (op === "q") stack.push(state);
      else if (op === "Q") state = stack.pop() ?? state;
      else if (op === "cm") state = { ...state, matrix: times(values, state.matrix) };
      else if (op === "re") path.push(...[[0, 0], [1, 1]].map(([i, j]) => at(state.matrix, values[0] + i * values[2], values[1] + j * values[3])));
      else if (["m", "l", "c", "v", "y"].includes(op)) for (let i = 0; i + 1 < values.length; i += 2) path.push(at(state.matrix, values[i], values[i + 1]));
      else if (op === "W" || op === "W*") isClipping = true;
      else if (PAINTS.has(op)) {
        if (isClipping && path.length > 0) state = { ...state, clip: overlap(state.clip, around(path)) };
        [path, isClipping] = [[], false];
      } else if (op === "Do") draw(own, String(args[0]).slice(1), state, depth);
    }
  }

  function draw(own: PDFDict, key: string, state: State, depth: number) {
    const ref = dictIn(own, "XObject")?.get(PDFName.of(key));
    const value = ref && own.context.lookup(ref);
    if (!(ref instanceof PDFRef) || !(value instanceof PDFRawStream)) return;
    const isForm = isDrawing(value);
    const matrix = isForm ? times(numbers(value.dict, "Matrix") ?? [1, 0, 0, 1, 0, 0], state.matrix) : state.matrix;
    const rect = placed(matrix, isForm ? ((numbers(value.dict, "BBox") ?? [0, 0, 0, 0]) as Rect) : [0, 0, 1, 1]);
    if (shared.has(ref)) {
      seen.add(ref);
      isCut ||= !holds(state.clip, rect);
    }
    if (isForm && depth < DEEPEST) walk(dictIn(value.dict, "Resources") ?? own, decoded(value), { matrix, clip: overlap(state.clip, rect) }, depth + 1);
  }

  walk(resources, content, { matrix: [1, 0, 0, 1, 0, 0], clip: page }, 0);
  return !isCut && [...shared].every((ref) => seen.has(ref));
}
