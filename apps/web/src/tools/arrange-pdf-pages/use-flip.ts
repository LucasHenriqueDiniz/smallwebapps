/** When the order changes, the other pages slide over to make room. */
import { useLayoutEffect, useRef, type RefObject } from "react";

const SLIDE_MS = 180;

export function useFlip(grid: RefObject<HTMLOListElement | null>, order: string) {
  const places = useRef(new Map<string, { left: number; top: number }>());
  const last = useRef(order);

  useLayoutEffect(() => {
    const isMoved = last.current !== order && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    last.current = order;
    for (const card of grid.current?.querySelectorAll<HTMLElement>("li[data-id]") ?? []) {
      // Measured inside the grid, so neither scrolling nor a slide still running counts.
      const now = { left: card.offsetLeft, top: card.offsetTop };
      const before = places.current.get(card.dataset.id!);
      places.current.set(card.dataset.id!, now);
      if (!isMoved || !before || (before.left === now.left && before.top === now.top)) continue;
      card.animate([{ transform: `translate(${before.left - now.left}px, ${before.top - now.top}px)` }, { transform: "none" }], { duration: SLIDE_MS, easing: "ease-out" });
    }
  });
}
