/** The buttons under each page of the strip. */
export type StripButton = "earlier" | "later" | "delete";

/** Where the keyboard goes once a button did its work, or null when the strip is gone. */
export function focusAfter(done: StripButton, at: number, count: number): { index: number; button: StripButton } | null {
  if (done === "delete") return count > 1 ? { index: Math.min(at, count - 2), button: "delete" } : null;
  const index = at + (done === "earlier" ? -1 : 1);
  // At either end the same arrow is turned off, and the other one is not.
  if (index === 0) return { index, button: "later" };
  return { index, button: index === count - 1 ? "earlier" : done };
}
