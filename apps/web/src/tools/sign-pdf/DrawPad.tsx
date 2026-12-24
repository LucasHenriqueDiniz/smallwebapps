import { useEffect, useRef, type PointerEvent } from "react";
import { cssOf, drawStrokes, type Ink, type Stroke } from "./stamp";

/** What a pen of this pad looks like beside its width, on a phone and on a wide screen alike. */
const THICKNESS = 1 / 150;
const [WIDE, HIGH] = [5, 2];

export type Pad = { width: number; height: number; thickness: number };
export const padOf = (canvas: HTMLCanvasElement): Pad => ({ width: canvas.clientWidth, height: canvas.clientHeight, thickness: Math.max(2.4, canvas.clientWidth * THICKNESS) });

type Props = {
  strokes: Stroke[];
  ink: Ink;
  onStrokes: (strokes: Stroke[], pad: Pad) => void;
};

export function DrawPad({ strokes, ink, onStrokes }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const isDown = useRef(false);

  useEffect(() => {
    const element = canvas.current!;
    const pad = padOf(element);
    const sharp = Math.max(2, window.devicePixelRatio);
    Object.assign(element, { width: pad.width * sharp, height: pad.height * sharp });
    const context = element.getContext("2d")!;
    context.scale(sharp, sharp);
    context.strokeStyle = cssOf(ink);
    drawStrokes(context, strokes, pad.thickness);
  }, [strokes, ink]);

  function pointsOf(event: PointerEvent<HTMLCanvasElement>): Stroke {
    const { left, top } = event.currentTarget.getBoundingClientRect();
    // A fast hand moves several times between two frames, and the browser keeps every stop.
    const stops = event.nativeEvent.getCoalescedEvents?.() ?? [];
    return (stops.length > 0 ? stops : [event.nativeEvent]).map(({ clientX, clientY }) => [clientX - left, clientY - top] as const);
  }

  function begin(event: PointerEvent<HTMLCanvasElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    isDown.current = true;
    onStrokes([...strokes, pointsOf(event)], padOf(event.currentTarget));
  }

  function goOn(event: PointerEvent<HTMLCanvasElement>) {
    if (!isDown.current || !event.isPrimary) return;
    onStrokes([...strokes.slice(0, -1), [...strokes[strokes.length - 1], ...pointsOf(event)]], padOf(event.currentTarget));
  }

  const end = () => { isDown.current = false; };

  return (
    <div className="sign-pad">
      <canvas ref={canvas} style={{ aspectRatio: `${WIDE} / ${HIGH}` }} role="img" aria-label={strokes.length ? "Your signature" : "Empty pad. Draw with a mouse, a finger or a pen."} onPointerDown={begin} onPointerMove={goOn} onPointerUp={end} onPointerCancel={end} />
      {strokes.length === 0 && <p>Sign here</p>}
    </div>
  );
}
