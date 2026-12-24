import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import type { Trip } from "./use-trip";

const LIFT_MS = 200;

/**
 * Moves the file and the ant from where they lay to where they are now, so the
 * ant is seen picking up the very file on the panel, and putting it back.
 */
export function useSamePlace(panel: RefObject<HTMLElement | null>, phase: Trip["phase"]) {
  const places = useRef<DOMRect[]>([]);
  const wasAtRest = useRef(phase === "rest");

  const actors = () => [...(panel.current?.querySelectorAll<HTMLElement>("[data-actor]") ?? [])];
  /** Measured from the panel's corner: the page may scroll in between. */
  const placesNow = () => {
    const { x = 0, y = 0 } = panel.current?.getBoundingClientRect() ?? {};
    return actors().map((actor) => actor.getBoundingClientRect()).map((box) => new DOMRect(box.x - x, box.y - y, box.width, box.height));
  };

  useLayoutEffect(() => {
    const before = places.current;
    const isAtRest = phase === "rest";
    const hasMoved = isAtRest !== wasAtRest.current;
    places.current = placesNow();
    wasAtRest.current = isAtRest;
    if (!hasMoved || before.length !== places.current.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    actors().forEach((actor, i) => {
      const [from, to] = [before[i], places.current[i]];
      const x = from.x + from.width / 2 - to.x - to.width / 2;
      const y = from.y + from.height / 2 - to.y - to.height / 2;
      // It ends wherever the stylesheet puts it. The offset matters: a lone frame without one is the last.
      actor.animate([{ offset: 0, transform: `translate(${x}px, ${y}px) scale(${from.width / to.width})` }], { duration: LIFT_MS, easing: "cubic-bezier(.3,1.3,.5,1)" });
    });
  });

  // The walk home belongs to the stylesheet, so where it has got to has to be looked up.
  useEffect(() => {
    if (phase !== "back") return;
    let frame = 0;
    const follow = () => { places.current = placesNow(); frame = requestAnimationFrame(follow); };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [phase]);
}
