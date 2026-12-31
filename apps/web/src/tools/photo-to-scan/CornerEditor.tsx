/** The photo with its four corners, moved with a finger, a mouse or the arrows. */
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Magnifier } from "./Magnifier";
import { isConvex, scaled, type Point, type Quad } from "./quad";

type Props = { view: ImageBitmap; quad: Quad; onQuad: (quad: Quad) => void };

const STEP = 0.002;
const LEAP = 0.02;
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const NAMES = ["Top left", "Top right", "Bottom right", "Bottom left"];

const within = (value: number) => Math.min(1, Math.max(0, value));

export function CornerEditor({ view, quad, onQuad }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [held, setHeld] = useState<number | null>(null);

  useEffect(() => {
    const element = canvas.current!;
    Object.assign(element, { width: view.width, height: view.height });
    element.getContext("2d")!.drawImage(view, 0, 0);
    return () => { element.width = 0; };
  }, [view]);

  /** A corner that would fold the shape over stays where it was. */
  function move(index: number, to: Point) {
    const next = quad.map((corner, i) => (i === index ? { x: within(to.x), y: within(to.y) } : corner)) as Quad;
    if (isConvex(scaled(next, view.width, view.height))) onQuad(next);
  }

  return (
    <div className="ps-table">
      <div className="ps-photo">
        <canvas ref={canvas} role="img" aria-label="Your photo" />
        <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
          <polygon points={quad.map(({ x, y }) => `${x},${y}`).join(" ")} />
        </svg>
        {quad.map((corner, i) => (
          <Handle key={NAMES[i]} at={corner} name={NAMES[i]} onMove={(to) => move(i, to)} onHold={(isHeld) => setHeld(isHeld ? i : null)} />
        ))}
        {held !== null && <Magnifier view={view} at={quad[held]} />}
      </div>
    </div>
  );
}

type HandleProps = { at: Point; name: string; onMove: (to: Point) => void; onHold: (isHeld: boolean) => void };

/** Dragged by how far the finger goes, so it does not jump to the middle of the finger. */
function Handle({ at, name, onMove, onHold }: HandleProps) {
  const drag = useRef<{ x: number; y: number; at: Point; width: number; height: number } | null>(null);

  function take(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const { width, height } = event.currentTarget.parentElement!.getBoundingClientRect();
    drag.current = { x: event.clientX, y: event.clientY, at, width, height };
    onHold(true);
  }

  function pull({ clientX, clientY }: PointerEvent) {
    const from = drag.current;
    if (from) onMove({ x: from.at.x + (clientX - from.x) / from.width, y: from.at.y + (clientY - from.y) / from.height });
  }

  function drop() {
    drag.current = null;
    onHold(false);
  }

  function press(event: KeyboardEvent) {
    const arrow = ARROWS[event.key];
    if (!arrow) return;
    event.preventDefault();
    const step = event.shiftKey ? LEAP : STEP;
    onHold(true);
    onMove({ x: at.x + arrow[0] * step, y: at.y + arrow[1] * step });
  }

  return (
    <button
      type="button"
      className="ps-corner"
      style={{ left: `${at.x * 100}%`, top: `${at.y * 100}%` }}
      aria-label={`${name} corner, ${Math.round(at.x * 100)}% across and ${Math.round(at.y * 100)}% down. Arrow keys move it, with Shift in larger steps.`}
      onPointerDown={take}
      onPointerMove={pull}
      onPointerUp={drop}
      onPointerCancel={drop}
      onKeyDown={press}
      onBlur={() => onHold(false)}
    />
  );
}
