/** The photo, with a line to put on the top of the head and another on the chin. */
import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { canvasFor } from "@/lib/picture";
import type { Point } from "./geometry";

/** Both in shares of the photo, from 0 to 1. */
export type Marks = { top: Point; chin: Point };
export type End = keyof Marks;

type Props = { picture: ImageBitmap; marks: Marks; isSet: Record<End, boolean>; topName: string; onMark: (end: End, to: Point) => void };

/** Sharp enough on a screen, and light to hold. */
const PREVIEW_AREA = 1_600_000;
const STEP = 0.0025;
const LEAP = 0.02;
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function MarkPhoto({ picture, marks, isSet, topName, onMark }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = canvas.current!;
    const { width, height } = canvasFor(picture, PREVIEW_AREA);
    Object.assign(element, { width, height });
    element.getContext("2d")!.drawImage(picture, 0, 0, width, height);
    return () => { element.width = 0; };
  }, [picture]);

  return (
    <div className="pp-table">
      <div className="pp-photo" ref={frame}>
        <canvas ref={canvas} role="img" aria-label="Your photo" />
        {(["top", "chin"] as const).map((end) => (
          <Line key={end} end={end} at={marks[end]} isSet={isSet[end]} name={end === "top" ? topName : "Chin"} box={() => frame.current!.getBoundingClientRect()} onMark={onMark} />
        ))}
      </div>
    </div>
  );
}

type LineProps = { end: End; at: Point; isSet: boolean; name: string; box: () => DOMRect; onMark: Props["onMark"] };

/** Dragged by how far the finger goes, so it does not jump to wherever it was taken hold of. */
function Line({ end, at, isSet, name, box, onMark }: LineProps) {
  const drag = useRef<{ x: number; y: number; at: Point } | null>(null);

  function take(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, at };
  }

  function pull(event: PointerEvent) {
    const from = drag.current;
    if (!from) return;
    const { width, height } = box();
    onMark(end, { x: from.at.x + (event.clientX - from.x) / width, y: from.at.y + (event.clientY - from.y) / height });
  }

  function press(event: KeyboardEvent) {
    const arrow = ARROWS[event.key];
    if (!arrow) return;
    event.preventDefault();
    const step = event.shiftKey ? LEAP : STEP;
    onMark(end, { x: at.x + arrow[0] * step, y: at.y + arrow[1] * step });
  }

  const drop = () => { drag.current = null; };
  return (
    <button
      type="button"
      className={`pp-line is-${end}`}
      style={{ left: `${at.x * 100}%`, top: `${at.y * 100}%` }}
      data-set={isSet || undefined}
      aria-label={`${name} line, ${Math.round(at.y * 100)}% down the photo. Arrow keys move it, with Shift in larger steps.`}
      onPointerDown={take}
      onPointerMove={pull}
      onPointerUp={drop}
      onPointerCancel={drop}
      onKeyDown={press}
    >
      <span>{name}</span>
    </button>
  );
}
