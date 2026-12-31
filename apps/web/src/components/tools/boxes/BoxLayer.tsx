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

/** What can be pressed: a handle, what a finger reaches around it, a box, or the page itself. */
const partOf = (target: EventTarget | null) => (target as Element | null)?.closest(".box-remove, .box-corner, .box-reach, .box-body, .box-layer");
/**
 * What a pointer is over. The target of the event does not say it: a phone sends a finger
 * to whatever takes clicks near there, and on the page beside a box that is the box.
 */
const partAt = ({ clientX, clientY, target }: PointerEvent) => (partOf(document.elementFromPoint(clientX, clientY)) ?? partOf(target))!;

/** What a pointer has in hand: a box to move, one to pull by a corner, or no box at all while it draws a new one. */
type Hold<T> = { pointer: number; from: Point; pressed: [number, number]; box?: T; corner?: Corner; isStill: boolean };

/**
 * Lies over a page and holds the boxes on it. A mouse draws one by dragging. A
 * finger has to be free to scroll, so it drops one with a tap and then moves it.
 */
export function BoxLayer<T extends Box>({ boxes, selected, onSelect, onChange, onRemove, onAdd, tapSize = { w: 0.2, h: 0.08 }, keepsShape, label, children }: Props<T>) {
  const layer = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<Place | null>(null);
  const hold = useRef<Hold<T> | null>(null);
  /**
   * What was pressed, and on which box, for the click that follows: by then a handle may be
   * gone from the page. A press that went somewhere has no click: it drew a box, moved one,
   * or let go of something else.
   */
  const press = useRef<{ pointer: number; on: Element; box?: T; at: Point; hasMoved: boolean } | null>(null);
  const hasRemoved = useRef(false);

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

  function boxOf(on: Element) {
    const id = on.closest<HTMLElement>(".box")?.dataset.id;
    return boxes.find((box) => String(box.id) === id);
  }

  /**
   * A tablet has a finger and may have a mouse too, so the event says which it is and not
   * the screen. Not a state: the same press goes on to ask what is under it.
   */
  const notice = ({ pointerType }: PointerEvent) => layer.current!.toggleAttribute("data-precise", pointerType !== "touch");

  const isFar = ({ pressed: [x, y] }: Hold<T>, { clientX, clientY }: PointerEvent) => Math.max(Math.abs(clientX - x), Math.abs(clientY - y)) > SHORTEST_DRAG;

  /** The press may be over by now: a finger came down after the mouse, and scrolled. */
  const wentSomewhere = () => { if (press.current) press.current.hasMoved = true; };

  const heldBy = ({ pointerId }: PointerEvent) => (hold.current?.pointer === pointerId ? hold.current : null);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    notice(event);
    // Two fingers zoom, and neither of them has the box.
    if (!event.isPrimary) {
      press.current = null;
      giveUp();
      return;
    }
    const on = partAt(event);
    const from = pointAt(event);
    const box = boxOf(on);
    // Around the box in hand, a tap is for the page under it. Around another, it picks that one.
    const isForPage = box?.id === selected && on.matches(".box-reach:not(.is-ne)");
    press.current = { pointer: event.pointerId, on, box: isForPage ? undefined : box, at: from, hasMoved: false };
    if (event.button !== 0) return;
    // A pen counts: the page scrolls under it too.
    const isFinger = event.pointerType !== "mouse";
    const isLeftAlone = box
      // On a box that is not in hand a finger is left to scroll. A tap picks it, with the click.
      ? on.matches(".box-remove, .is-ne") || (isFinger && box.id !== selected)
      : !onAdd || event.pointerType === "touch";
    if (isLeftAlone) return;
    // Not on the handle: that one leaves the page when another box is picked. The cursor would be the one of the layer.
    layer.current!.setPointerCapture(event.pointerId);
    layer.current!.style.cursor = getComputedStyle(on).cursor;
    hold.current = { pointer: event.pointerId, from, pressed: [event.clientX, event.clientY], box, corner: box && cornerAt(on, event), isStill: isFinger };
    if (box) onSelect(box.id);
  }

  function cornerAt(on: Element, { pointerType, clientX, clientY }: PointerEvent): Corner | undefined {
    if (on.matches(".is-se")) return "se";
    if (on.matches(".is-nw")) return "nw";
    // The upper corner is drawn half over the box, where a finger looks for it too.
    const { left, top } = on.closest(".box")!.getBoundingClientRect();
    return pointerType === "touch" && Math.hypot(clientX - left, clientY - top) < FINGERTIP ? "nw" : undefined;
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    notice(event);
    const held = heldBy(event);
    if (!held) return;
    // The button came up under a menu, or with another one still down, and nothing said so.
    if (event.pointerType !== "touch" && !(event.buttons & 1)) return letGo();
    const { from, box, corner } = held;
    const { x, y } = pointAt(event);
    if (!box) {
      // Drawn and taken back to where it began, it is no click either.
      if (isFar(held, event)) wentSomewhere();
      setDraft(drawn(from, { x, y }));
      return;
    }
    // A finger shakes as it presses.
    if (held.isStill && !isFar(held, event)) return;
    held.isStill = false;
    wentSomewhere();
    lay(box, corner ? resized(box, corner, x - from.x, y - from.y, keepsShape) : moved(box, x - from.x, y - from.y));
  }

  /** Only the place changes. How the box looks may have been changed since it was pressed. */
  function lay({ id }: T, { x, y, w, h }: Place) {
    const box = boxes.find((one) => one.id === id);
    if (box) onChange({ ...box, x, y, w, h });
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    // The click that comes is of this pointer, and not of another one that pressed something since.
    if (event.pointerId !== press.current?.pointer) wentSomewhere();
    // Of a finger that slipped, the browser knows whether it was a tap.
    else if (event.pointerType !== "touch" && partAt(event) !== press.current.on) wentSomewhere();
    const held = heldBy(event);
    if (!held) return;
    if (!held.box) endDrawing(held, event);
    letGo();
  }

  /** Ends where the button was let go. The draft on a slow screen is still a step behind, and would leave the last letters out. */
  function endDrawing(held: Hold<T>, event: PointerEvent) {
    // By the pointer and not by what was drawn: over the edge of the page, hardly any of that is left.
    if (isFar(held, event)) wentSomewhere();
    const place = drawn(held.from, pointAt(event));
    const { width, height } = layer.current!.getBoundingClientRect();
    if (Math.min(place.w * width, place.h * height) > SHORTEST_DRAG) onAdd?.(place, { x: place.x + place.w / 2, y: place.y + place.h / 2 });
  }

  function onPointerCancel(event: PointerEvent) {
    if (press.current?.pointer === event.pointerId) press.current = null;
    if (heldBy(event)) giveUp();
  }

  /** The gesture turned out to be a scroll or a zoom. What it had begun to do to a box is undone. */
  function giveUp() {
    const held = hold.current;
    if (held?.box && !held.isStill) lay(held.box, held.box);
    letGo();
  }

  function letGo() {
    const held = hold.current;
    if (!held) return;
    hold.current = null;
    setDraft(null);
    const page = layer.current!;
    page.style.cursor = "";
    if (page.hasPointerCapture(held.pointer)) page.releasePointerCapture(held.pointer);
  }

  /** What was clicked, and where: what was pressed. A key or a screen reader clicks without a press. */
  function clicked(event: MouseEvent) {
    const pressed = event.detail > 0 ? press.current : null;
    press.current = null;
    if (pressed) return pressed.hasMoved ? null : pressed;
    const on = partOf(event.target)!;
    return { on, box: boxOf(on), at: pointAt(event) };
  }

  function onClick(event: MouseEvent) {
    const click = clicked(event);
    if (!click) return;
    const { on, box, at } = click;
    // A phone may have sent the focus to the box next door, where Delete would remove it.
    const focus = (place: HTMLElement | null) => place?.focus({ preventScroll: true });
    if (!box) {
      focus(layer.current);
      if (onAdd) onAdd(around(at, tapSize.w, tapSize.h), at);
      else onSelect(null);
    } else if (on.matches(".box-remove, .is-ne")) remove(box.id);
    else {
      focus(layer.current!.querySelector(`[data-id="${box.id}"] .box-body`));
      onSelect(box.id);
    }
  }

  return (
    <div
      ref={layer}
      className="box-layer"
      tabIndex={-1}
      data-draws={onAdd ? "" : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onClick={onClick}
    >
      {boxes.map((box, i) => (
        <PlacedBox key={box.id} box={box} isSelected={box.id === selected} keepsShape={keepsShape} label={label(box, i)} onSelect={onSelect} onChange={onChange} onRemove={remove}>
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
  children?: ReactNode;
};

/** The layer answers the pointers on it, from what each one is over. The keyboard is answered here. */
function PlacedBox<T extends Box>({ box, isSelected, keepsShape, label, onSelect, onChange, onRemove, children }: PlacedProps<T>) {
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
    <div className="box" style={asStyle(box)} data-id={box.id} data-selected={isSelected || undefined}>
      <span className="box-reach" aria-hidden="true" />
      {isSelected && (
        <>
          <span className="box-reach is-nw" aria-hidden="true" />
          <span className="box-reach is-se" aria-hidden="true" />
          <span className="box-reach is-ne" aria-hidden="true" />
        </>
      )}
      <div className="box-body" role="button" tabIndex={0} aria-label={`${label}. Arrows move it, Shift and arrows change its size, Delete removes it.`} onFocus={() => onSelect(box.id)} onKeyDown={onKeyDown}>{children}</div>
      {isSelected && (
        <>
          <span className="box-corner is-nw" aria-hidden="true" />
          <span className="box-corner is-se" aria-hidden="true"><MoveDiagonal2 size={14} /></span>
          <button type="button" className="box-remove" aria-label={`Remove: ${label}`}><X size={16} aria-hidden="true" /></button>
        </>
      )}
    </div>
  );
}
