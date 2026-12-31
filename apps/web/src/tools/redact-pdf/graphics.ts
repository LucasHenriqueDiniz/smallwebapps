/** The graphics state as the list of operations changes it: where things land and what cuts them. */
import { around, corners, IDENTITY, isUpright, overlap, times, type Matrix, type Point, type Rect } from "./geometry";
import { startText, type Font, type TextState } from "./text-state";

type State = { matrix: Matrix; clip: Rect; isUpright: boolean; alpha: number; blend: string; isFaded: boolean; text: TextState };
export type Handler = (args: unknown[]) => boolean | void;

export type Pen = ReturnType<typeof graphics>["pen"];

export function graphics(view: Rect, fontNamed: (name: string) => Font) {
  const stack: State[] = [];
  const masks: boolean[] = [];
  const pen = {
    now: { matrix: IDENTITY, clip: view, isUpright: true, alpha: 1, blend: "source-over", isFaded: false, text: startText } as State,
    isClipping: false,
    isClippedByText: false,
    isInMask: () => masks.includes(true),
    clipTo(points: Point[], isBox: boolean) {
      const { clip, isUpright: wasUpright } = pen.now;
      pen.now = { ...pen.now, clip: overlap(clip, around(points)), isUpright: wasUpright && isBox && isUpright(points) };
    },
  };
  const save = () => void stack.push(pen.now);
  const restore = () => void (pen.now = stack.pop() ?? pen.now);
  const transform = (matrix: ArrayLike<number>) => void (pen.now = { ...pen.now, matrix: times(Array.from(matrix), pen.now.matrix) });
  const window = (matrix: Matrix, box: ArrayLike<number>) => pen.clipTo(corners(matrix, Array.from(box) as Rect), true);

  const handlers: Record<string, Handler> = {
    save,
    restore,
    transform: (args) => transform(args as number[]),
    clip: () => void (pen.isClipping = true),
    eoClip: () => void (pen.isClipping = true),
    paintFormXObjectBegin([matrix, box]) {
      save();
      if (matrix) transform(matrix as Matrix);
      if (box) window(pen.now.matrix, box as Rect);
    },
    paintFormXObjectEnd: restore,
    beginGroup([group]) {
      const { matrix, bbox, smask } = group as { matrix?: Matrix; bbox?: Rect; smask?: unknown };
      save();
      masks.push(Boolean(smask));
      if (bbox) window(matrix ? times(Array.from(matrix), pen.now.matrix) : pen.now.matrix, bbox);
    },
    endGroup: () => {
      masks.pop();
      restore();
    },
    setGState([entries]) {
      for (const [key, value] of entries as [string, never][]) {
        if (key === "ca") pen.now = { ...pen.now, alpha: value };
        if (key === "BM") pen.now = { ...pen.now, blend: value };
        if (key === "SMask") pen.now = { ...pen.now, isFaded: Boolean(value) };
      }
    },
    setFont([name, size]) {
      const signed = size as number;
      pen.now = { ...pen.now, text: { ...pen.now.text, font: fontNamed(name as string), size: Math.abs(signed), direction: signed < 0 ? -1 : 1 } };
    },
    endText: () => {
      // Text used as a window has the shape of its letters.
      if (pen.isClippedByText) pen.now = { ...pen.now, isUpright: false };
      pen.isClippedByText = false;
    },
  };
  return { pen, handlers };
}
