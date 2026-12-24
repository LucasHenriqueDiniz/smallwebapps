import { useLayoutEffect } from "react";

/**
 * What the ant brings back. The hole it went into is remembered as it goes in;
 * once the result is on the page, its pieces come out of there and fly to where
 * they belong. They are the real pieces, already in place, so skipping the
 * flight only means they are there.
 */
const FLIGHT_MS = 440;
const BETWEEN_MS = 26;
const HOLE_LEAVES_MS = 260;
/** Past this, the result has nothing to do with the hole any more. */
const FORGET_MS = 20_000;
/** How much of a result has to show, in pixels, for the page to stay where it is. */
const ENOUGH_TO_SEE = 200;
/** Pieces take turns leaning left and right on the way. */
const LEAN = 14;

type Departure = { hole: HTMLElement; box: DOMRect; at: number };
let departure: Departure | null = null;

/** Remembers the hole on the screen, as it looks now. */
export function departFrom(hole: HTMLElement | null) {
  departure = hole && { hole: hole.cloneNode(true) as HTMLElement, box: hole.getBoundingClientRect(), at: performance.now() };
}

/** The hole again, over the new page, where the visitor was looking at it. */
function leaveHole({ hole, box }: Departure): HTMLElement {
  hole.classList.add("trip-hole-left");
  Object.assign(hole.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
  document.body.append(hole);
  return hole;
}

const LANDING = "trip-landing";

const isOnScreen = ({ top, bottom, left, right }: DOMRect) => bottom > 0 && right > 0 && top < innerHeight && left < innerWidth;

/** Brings the pieces out of the hole, if the ant went in a moment ago. Any press, key or scroll ends it. */
export function land(pieces: Iterable<HTMLElement>) {
  const from = departure;
  departure = null;
  if (!from || performance.now() - from.at > FORGET_MS || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const mouth = { x: from.box.left + from.box.width / 2, y: from.box.top + from.box.height * 0.7 };
  const flying = [...pieces].map((piece) => ({ piece, box: piece.getBoundingClientRect() })).filter(({ box }) => isOnScreen(box));
  const hole = leaveHole(from);
  // A row that scrolls sideways would cut off whatever is not there yet.
  const homes = new Set(flying.map(({ piece }) => piece.parentElement));
  homes.forEach((home) => home?.classList.add(LANDING));
  const flights = flying.map(({ piece, box }, i) => {
    const x = mouth.x - (box.left + box.width / 2);
    const y = mouth.y - (box.top + box.height / 2);
    piece.style.zIndex = "60";
    const flight = piece.animate(
      [
        { transform: `translate(${x}px, ${y}px) scale(.04) rotate(${i % 2 ? LEAN : -LEAN}deg)`, opacity: 0 },
        { opacity: 1, offset: 0.12 },
        { transform: "none", opacity: 1 },
      ],
      { duration: FLIGHT_MS, delay: i * BETWEEN_MS, easing: "cubic-bezier(.2,.9,.25,1.04)", fill: "backwards" },
    );
    void flight.finished.catch(() => undefined).then(() => { piece.style.zIndex = ""; });
    return flight;
  });
  const leaving = hole.animate(
    [{ transform: "none" }, { transform: "translateY(12%) scale(1.06, .86)", offset: 0.3 }, { transform: "translateY(60%) scale(.7, 0)" }],
    { duration: HOLE_LEAVES_MS, delay: flights.length * BETWEEN_MS + FLIGHT_MS * 0.35, easing: "ease-in", fill: "forwards" },
  );

  const all = [...flights, leaving];
  const hurry = () => all.forEach((animation) => animation.finish());
  const events = ["pointerdown", "keydown", "wheel", "touchmove"] as const;
  events.forEach((name) => addEventListener(name, hurry, { passive: true, once: true }));
  void Promise.allSettled(all.map(({ finished }) => finished)).then(() => {
    hole.remove();
    homes.forEach((home) => home?.classList.remove(LANDING));
    events.forEach((name) => removeEventListener(name, hurry));
  });
}

/** For a tool whose result shows under its panel: the parts of it marked `data-result` come out of the hole. */
export function useLanding(isShown: boolean) {
  useLayoutEffect(() => {
    if (!isShown) return;
    const pieces = document.querySelectorAll<HTMLElement>("[data-result]");
    // On a phone the result starts below the screen, and nobody would know it came.
    const isOutOfSight = pieces.length > 0 && pieces[0].getBoundingClientRect().top > innerHeight - ENOUGH_TO_SEE;
    if (isOutOfSight) document.querySelector(".drop-zone")?.scrollIntoView({ block: "start", behavior: "instant" });
    land(pieces);
  }, [isShown]);
}
