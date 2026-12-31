/** A closer look around the corner being moved, held above the finger that covers it. */
import { useEffect, useRef } from "react";
import type { Point } from "./quad";

const SIZE = 132;
/** Of the width of the photo, how much the circle shows. */
const SHOWN = 0.1;

export function Magnifier({ view, at }: { view: ImageBitmap; at: Point }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = canvas.current!.getContext("2d")!;
    const side = view.width * SHOWN;
    context.fillStyle = "#101a33";
    context.fillRect(0, 0, SIZE * 2, SIZE * 2);
    context.drawImage(view, at.x * view.width - side / 2, at.y * view.height - side / 2, side, side, 0, 0, SIZE * 2, SIZE * 2);
    context.fillStyle = "#ff9142";
    context.fillRect(SIZE - 2, SIZE - 30, 4, 60);
    context.fillRect(SIZE - 30, SIZE - 2, 60, 4);
  }, [view, at]);

  // Near the top of the photo there is no room above, so it goes below.
  const isBelow = at.y < 0.28;
  return (
    <canvas ref={canvas} width={SIZE * 2} height={SIZE * 2} className="ps-magnifier" aria-hidden="true" style={{ left: `clamp(0px, calc(${at.x * 100}% - ${SIZE / 2}px), calc(100% - ${SIZE}px))`, top: `calc(${at.y * 100}% + ${isBelow ? 48 : -48 - SIZE}px)` }} />
  );
}
