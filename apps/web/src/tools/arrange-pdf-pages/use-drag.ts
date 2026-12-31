/** Carrying pages with a mouse, or with a finger on the grip. */
import { useRef, type PointerEvent, type RefObject } from "react";
import { moved } from "./pages";
import type { Arrangement } from "./use-arrangement";

/** Less than this is a click with a shaky hand. */
const SHORTEST = 6;
/** How close to the top or bottom of the screen the page starts to scroll, and how fast. */
const [TOP_EDGE, BOTTOM_EDGE, FASTEST] = [200, 90, 18];

type At = { x: number; y: number };

/** A copy of the card under the pointer. A cloned canvas comes out empty, so its picture is drawn again. */
function ghostOf(card: HTMLElement, count: number): HTMLElement {
  const ghost = card.cloneNode(true) as HTMLElement;
  const [from, to] = [card.querySelector("canvas"), ghost.querySelector("canvas")];
  if (from?.width && to) to.getContext("2d")!.drawImage(from, 0, 0);
  ghost.className = "arrange-ghost";
  ghost.style.width = `${card.offsetWidth}px`;
  if (count > 1) ghost.dataset.count = String(count);
  ghost.setAttribute("aria-hidden", "true");
  card.closest(".arrange")!.append(ghost);
  return ghost;
}

/** Which place in the grid the pointer is over, or -1. Read from the layout, which a card still sliding does not change. */
function slotAt(grid: HTMLElement, { x, y }: At): number {
  const box = grid.getBoundingClientRect();
  const [left, top] = [x - box.left - grid.clientLeft, y - box.top - grid.clientTop];
  return [...grid.querySelectorAll<HTMLElement>("li[data-id]")].findIndex(
    (card) => left >= card.offsetLeft && left < card.offsetLeft + card.offsetWidth && top >= card.offsetTop && top < card.offsetTop + card.offsetHeight);
}

export function useDrag(grid: RefObject<HTMLOListElement | null>, arrangement: Arrangement) {
  const current = useRef(arrangement);
  current.current = arrangement;
  /** The click that ends a drag is not a click on the page. */
  const hasDragged = useRef(false);

  function start(event: PointerEvent<HTMLElement>, id: number) {
    hasDragged.current = false;
    const target = event.target as HTMLElement;
    if (event.button !== 0 || (event.pointerType !== "mouse" && !target.closest("[data-handle]"))) return;
    if (target.closest("[data-action]")) return;
    const card = event.currentTarget;
    const from = { x: event.clientX, y: event.clientY };
    let ids = current.current.group(id);
    let at: At = from;
    let ghost: HTMLElement | null = null;
    let frame = 0;

    // Read from the pages as they are now: a file may finish opening while one is carried.
    const aim = () => {
      const slot = slotAt(grid.current!, at);
      if (slot < 0) return;
      const { list, preview } = current.current;
      if (moved(list, ids, slot).some((sheet, i) => sheet !== list[i])) preview(slot, id);
    };
    const scroll = () => {
      const [above, below] = [TOP_EDGE - at.y, at.y - (innerHeight - BOTTOM_EDGE)];
      const by = above > 0 ? -Math.min(1, above / TOP_EDGE) : below > 0 ? Math.min(1, below / BOTTOM_EDGE) : 0;
      if (by !== 0) {
        scrollBy({ top: by * FASTEST, behavior: "instant" });
        aim();
      }
      frame = requestAnimationFrame(scroll);
    };
    const move = (moving: globalThis.PointerEvent) => {
      at = { x: moving.clientX, y: moving.clientY };
      if (!ghost && Math.hypot(at.x - from.x, at.y - from.y) < SHORTEST) return;
      if (!ghost) {
        // A key may have taken the page out between the press and the move.
        if (!current.current.list.some((sheet) => sheet.id === id)) return end(false);
        ids = current.current.group(id);
        ghost = ghostOf(card, ids.size);
        hasDragged.current = true;
        current.current.pick(id);
        frame = requestAnimationFrame(scroll);
      }
      ghost.style.transform = `translate(${at.x - ghost.offsetWidth / 2}px, ${at.y - 40}px) rotate(3deg)`;
      aim();
    };
    const end = (isKept: boolean) => {
      cancelAnimationFrame(frame);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", cancel);
      removeEventListener("keydown", key, true);
      if (!ghost) return;
      ghost.remove();
      if (isKept) current.current.drop(id);
      else current.current.cancel();
    };
    const up = () => end(true);
    const cancel = () => end(false);
    // While the mouse carries a page, the keyboard only gives up.
    const key = (pressed: KeyboardEvent) => {
      if (!ghost) return;
      pressed.preventDefault();
      pressed.stopPropagation();
      if (pressed.key === "Escape") end(false);
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", cancel);
    addEventListener("keydown", key, true);
  }

  return { start, hasDragged };
}
