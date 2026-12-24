import { useEffect, useRef, type PointerEvent } from "react";
import { cssOf, drawStrokes, PAD_SHAPE, type Ink, type Stroke } from "./stamp";

type Props = { strokes: Stroke[]; ink: Ink; onStrokes: (strokes: Stroke[]) => void };

export function DrawPad({ strokes, ink, onStrokes }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const isDown = useRef(false);

  useEffect(() => {
    const element = canvas.current!;
    const width = Math.round(element.clientWidth * Math.max(2, window.devicePixelRatio));
    Object.assign(element, { width, height: Math.round(width / PAD_SHAPE) });
    const context = element.getContext("2d")!;
    context.strokeStyle = cssOf(ink);
    drawStrokes(context, strokes, width);
  }, [strokes, ink]);

  /** In shares of the width of the pad, so a phone turned half way loses nothing. */
  function pointsOf(event: PointerEvent<HTMLCanvasElement>): Stroke {
    const { left, top, width } = event.currentTarget.getBoundingClientRect();
    // A fast hand moves several times between two frames, and the browser keeps every stop.
    const stops = event.nativeEvent.getCoalescedEvents?.() ?? [];
    return (stops.length > 0 ? stops : [event.nativeEvent]).map(({ clientX, clientY }) => [(clientX - left) / width, (clientY - top) / width] as const);
  }

  function begin(event: PointerEvent<HTMLCanvasElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    isDown.current = true;
    onStrokes([...strokes, pointsOf(event)]);
  }

  function goOn(event: PointerEvent<HTMLCanvasElement>) {
    if (!isDown.current || !event.isPrimary) return;
    onStrokes([...strokes.slice(0, -1), [...strokes[strokes.length - 1], ...pointsOf(event)]]);
  }

  const end = () => { isDown.current = false; };

  return (
    <div className="sign-pad">
      <canvas ref={canvas} style={{ aspectRatio: PAD_SHAPE }} role="img" aria-label={strokes.length ? "Your signature" : "Empty pad. Draw with a mouse, a finger or a pen."} onPointerDown={begin} onPointerMove={goOn} onPointerUp={end} onPointerCancel={end} />
      {strokes.length === 0 && <p>Sign here</p>}
    </div>
  );
}
