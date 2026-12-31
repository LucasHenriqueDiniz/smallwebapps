/** Marks of a chart that one Tab reaches and the arrows walk, so the keyboard reads what the mouse does. */
import { useState, type KeyboardEvent } from "react";

/** `start` is what is read out before anybody touches the chart. */
export function useRoving(total: number, columns: number, start: number) {
  const [picked, setPicked] = useState(start);
  const at = Math.min(picked, total - 1);
  const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns, Home: -total, End: total };

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const step = steps[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? total - 1 : at + step;
    if (next < 0 || next >= total) return;
    setPicked(next);
    event.currentTarget.querySelector<HTMLElement>(`[data-at="${next}"]`)?.focus();
  }

  const cell = (index: number) => ({
    type: "button" as const,
    "data-at": index,
    "aria-current": index === at || undefined,
    tabIndex: index === at ? 0 : -1,
    onFocus: () => setPicked(index),
    onClick: () => setPicked(index),
    onPointerEnter: () => setPicked(index),
  });
  return { at, onKeyDown, cell };
}

export const busiest = (values: readonly number[]) => values.reduce((best, value, i) => (value > values[best] ? i : best), 0);
