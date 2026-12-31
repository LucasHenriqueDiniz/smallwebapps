import { useState } from "react";
import type { Point } from "./geometry";
import type { End, Marks } from "./MarkPhoto";

const START: Marks = { top: { x: 0.5, y: 0.25 }, chin: { x: 0.5, y: 0.6 } };
/** The chin stays at least this far under the top of the head, as a share of the photo. */
const APART = 0.03;

const between = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** The two lines, and whether each has been put somewhere: where they start means nothing. */
export function useMarks() {
  const [marks, setMarks] = useState(START);
  const [isSet, setSet] = useState({ top: false, chin: false });

  function mark(end: End, to: Point) {
    setMarks((old) => {
      const y = end === "top" ? between(to.y, 0, old.chin.y - APART) : between(to.y, old.top.y + APART, 1);
      return { ...old, [end]: { x: between(to.x, 0, 1), y } };
    });
    setSet((old) => ({ ...old, [end]: true }));
  }

  return { marks, isSet, isMarked: isSet.top && isSet.chin, mark };
}
