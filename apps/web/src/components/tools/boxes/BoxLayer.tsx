import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { MoveDiagonal2, X } from "lucide-react";
import { around, drawn, moved, resized, type Box, type Corner, type Place, type Point } from "./box";
import "./boxes.css";

type Props<T extends Box> = {
  boxes: T[];
  selected: number | null;
  onSelect: (id: number | null) => void;
  onChange: (box: T) => void;
  onRemove: (id: number) => void;
  /**
   * A new box, drawn or dropped with a tap, and the point that was pressed. Near an
   * edge that is not the middle of the box, which is kept inside the page. Without
   * this, the layer only moves the ones it has.
   */
  onAdd?: (place: Place, middle: Point) => void;
  /** The size of one dropped with a tap. */
  tapSize?: { w: number; h: number };
  keepsShape?: boolean;
  /** "Box 2 of 3", for whoever cannot see it. */
  label: (box: T, index: number) => string;
  children?: (box: T) => ReactNode;
};

const STEP = 0.005;
/** In pixels on the screen. Less than this is a hand that shook, not a box. */
const SHORTEST_DRAG = 4;
/** In pixels, how far from the middle of a handle a finger still takes it. */
const FINGERTIP = 22;
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] };
const asStyle = ({ x, y, w, h }: Place): CSSProperties => ({ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` });

/**
 * Lies over a page and holds the boxes on it. A mouse draws one by dragging. A
 * finger has to be free to scroll, so it drops one with a tap and then moves it.
 */
export function BoxLayer<T extends Box>({ boxes, selected, onSelect, onChange, onRemove, onAdd, tapSize = { w: 0.2, h: 0.08 }, keepsShape, label, children }: Props<T>) {
  const layer = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<Place | null>(null);
  const start = useRef<Point | null>(null);
  const hasDrawn = useRef(false);
  const hasRemoved = useRef(false);
  /** What pointed here last. A tablet has a finger and may have a mouse too, so the event says it and not the screen. */
  const [isTouch, setTouch] = useState(true);
  const notice = ({ pointerType }: PointerEvent) => setTouch(pointerType === "touch");

  // The box that had the focus is gone, and the keyboard would start over from the top of the page.
  useEffect(() => {
    if (!hasRemoved.current) return;
    hasRemoved.current = false;
    (layer.current?.querySelector<HTMLElement>(".box-body") ?? layer.current)?.focus({ preventScroll: true });
  }, [boxes.length]);

  function remove(id: number) {
    hasRemoved.current = true;
    onRemove(id);
  }

  function pointAt({ clientX, clientY }: { clientX: number; clientY: number }): Point {
    const page = layer.current!.getBoundingClientRect();
    return { x: (clientX - page.left) / page.width, y: (clientY - page.top) / page.height };
  }

  function beginDrawing(event: PointerEvent<HTMLDivElement>) {
    hasDrawn.current = false;
    if (!onAdd || event.pointerType === "touch" || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    start.current = pointAt(event);
  }

  function goOnDrawing(event: PointerEvent<HTMLDivElement>) {
    if (start.current) setDraft(drawn(start.current, pointAt(event)));
  }

  /** Ends where the button was let go. The draft on a slow screen is still a step behind, and would leave the last letters out. */
  function endDrawing(event: PointerEvent<HTMLDivElement>) {
    const place = start.current && drawn(start.current, pointAt(event));
    const { width, height } = layer.current!.getBoundingClientRect();
    const sides = place ? [place.w * width, place.h * height] : [0, 0];
    hasDrawn.current = Math.max(...sides) > SHORTEST_DRAG;
    if (place && Math.min(...sides) > SHORTEST_DRAG) onAdd?.(place, { x: place.x + place.w / 2, y: place.y + place.h / 2 });
    forgetDrawing();
  }

  function forgetDrawing() {
    start.current = null;
    setDraft(null);
  }

  /** A press that did not go anywhere. It comes after the drag it may have ended. */
  function tap(event: MouseEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || hasDrawn.current) return;
    tapAt(pointAt(event));
  }

  function tapAt(point: Point) {
    if (onAdd) onAdd(around(point, tapSize.w, tapSize.h), point);
    else onSelect(null);
  }

  return (
    <div
      ref={layer}
      className="box-layer"
      tabIndex={-1}
      data-draws={onAdd ? "" : undefined}
      data-touch={isTouch || undefined}
      onPointerDownCapture={notice}
      onPointerMoveCapture={notice}
      onPointerDown={(event) => { if (event.target === event.currentTarget) beginDrawing(event); }}
      onPointerMove={goOnDrawing}
      onPointerUp={endDrawing}
      onPointerCancel={forgetDrawing}
      onClick={tap}
    >
      {boxes.map((box, i) => (
        <PlacedBox key={box.id} box={box} isSelected={box.id === selected} keepsShape={keepsShape} label={label(box, i)} pointAt={pointAt} onSelect={onSelect} onChange={onChange} onRemove={remove} onTapAt={tapAt}>
          {children?.(box)}
        </PlacedBox>
      ))}
      {draft && <div className="box box-draft" style={asStyle(draft)} />}
    </div>
  );
}

type PlacedProps<T extends Box> = Pick<Props<T>, "onSelect" | "onChange" | "onRemove" | "keepsShape"> & {
  box: T;
  isSelected: boolean;
  label: string;
  pointAt: (event: { clientX: number; clientY: number }) => Point;
  /** A tap on bare page that the reach of the box in hand took. */
  onTapAt: (point: Point) => void;
  children?: ReactNode;
};

function PlacedBox<T extends Box>({ box, isSelected, keepsShape, label, pointAt, onSelect, onChange, onRemove, onTapAt, children }: PlacedProps<T>) {
  const body = useRef<HTMLDivElement>(null);
  /** What is being dragged and by which pointer, and how it was when the drag began. */
  const drag = useRef<{ pointer: number; from: Point; press: [number, number]; box: T; corner: Corner | null; isStill: boolean } | null>(null);
  /** Where a finger tapped, for the click that follows: that one does not say in every browser what pressed. */
  const tapped = useRef<Point | null>(null);

  function pick(event: PointerEvent<HTMLElement>, handle: Corner | null) {
    tapped.current = null;
    // A pen counts: the page scrolls under it too.
    const isFinger = event.pointerType !== "mouse";
    // A finger on a box that is not in hand is left to scroll. A tap picks it, through focus or click.
    if (event.button !== 0 || (isFinger && !isSelected)) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    // The upper corner is drawn half over the box, where a finger looks for it too.
    const { left, top } = body.current!.getBoundingClientRect();
    const corner = handle ?? (isFinger && Math.hypot(event.clientX - left, event.clientY - top) < FINGERTIP ? "nw" : null);
    drag.current = { pointer: event.pointerId, from: pointAt(event), press: [event.clientX, event.clientY], box, corner, isStill: isFinger };
    onSelect(box.id);
  }

  /** Of two fingers on one box, the last to come down has it. The other would pull it from where that one is. */
  const heldBy = ({ pointerId }: PointerEvent) => (drag.current?.pointer === pointerId ? drag.current : null);

  function pull(event: PointerEvent<HTMLElement>) {
    const held = heldBy(event);
    if (!held) return;
    const { from, press, box: before, corner, isStill } = held;
    // A finger shakes as it presses.
    if (isStill && Math.hypot(event.clientX - press[0], event.clientY - press[1]) < SHORTEST_DRAG) return;
    held.isStill = false;
    const { x, y } = pointAt(event);
    onChange(corner ? resized(before, corner, x - from.x, y - from.y, keepsShape) : moved(before, x - from.x, y - from.y));
  }

  const drop = () => { drag.current = null; };

  function release(event: PointerEvent<HTMLElement>) {
    const held = heldBy(event);
    if (!held) return;
    drop();
    tapped.current = held.isStill ? held.from : null;
  }

  /** Around the box in hand a tap is for the page under it. Around another it picks that one. */
  function onClickReach() {
    if (tapped.current) return onTapAt(tapped.current);
    body.current!.focus({ preventScroll: true });
    onSelect(box.id);
  }

  const handles = (handle: Corner | null) => ({ onPointerDown: (event: PointerEvent<HTMLElement>) => pick(event, handle), onPointerMove: pull, onPointerUp: release, onPointerCancel: drop });
  const reach = (handle: Corner | null) => ({ "aria-hidden": true, onClick: onClickReach, ...handles(handle) });

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      onRemove(box.id);
      return;
    }
    const step = ARROWS[event.key];
    if (!step) return;
    event.preventDefault();
    const [dx, dy] = step;
    onChange(event.shiftKey ? resized(box, "se", keepsShape ? dx + dy : dx, dy, keepsShape) : moved(box, dx, dy));
  }

  return (
    <div className="box" style={asStyle(box)} data-selected={isSelected || undefined}>
      <span className="box-reach" {...reach(null)} />
      {isSelected && (
        <>
          <span className="box-reach is-nw" {...reach("nw")} />
          <span className="box-reach is-se" {...reach("se")} />
          <span className="box-reach is-ne" aria-hidden="true" onClick={() => onRemove(box.id)} />
        </>
      )}
      <div ref={body} className="box-body" role="button" tabIndex={0} aria-label={`${label}. Arrows move it, Shift and arrows change its size, Delete removes it.`} onFocus={() => onSelect(box.id)} onClick={() => onSelect(box.id)} onKeyDown={onKeyDown} {...handles(null)}>{children}</div>
      {isSelected && (
        <>
          <span className="box-corner is-nw" aria-hidden="true" {...handles("nw")} />
          <span className="box-corner is-se" aria-hidden="true" {...handles("se")}><MoveDiagonal2 size={14} /></span>
          <button type="button" className="box-remove" aria-label={`Remove: ${label}`} onClick={() => onRemove(box.id)}><X size={16} aria-hidden="true" /></button>
        </>
      )}
    </div>
  );
}
