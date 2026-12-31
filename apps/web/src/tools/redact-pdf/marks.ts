import type { Box, Place } from "@/components/tools/boxes/box";

/** A box on a page. `origin` is the box it was copied from to every page, or itself. */
export type Mark = Box & { page: number; origin: number };

export const pagesOf = (marks: readonly Mark[]) => [...new Set(marks.map(({ page }) => page))].sort((a, b) => a - b);

const counted = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

export const tally = (marks: readonly Mark[]) => `${counted(marks.length, "box", "boxes")} on ${counted(pagesOf(marks).length, "page", "pages")}`;

/** The same box on every page. Pressed again after moving it, the copies follow and do not double. */
export function onEveryPage(marks: readonly Mark[], one: Mark, pages: number, nextId: () => number): Mark[] {
  const others = marks.filter(({ origin, id }) => origin !== one.origin || id === one.id);
  const copies = Array.from({ length: pages }, (_, i) => i + 1)
    .filter((page) => page !== one.page)
    .map((page) => ({ ...one, id: nextId(), page }));
  return [...others, ...copies];
}

export const hasCopies = (marks: readonly Mark[], one: Mark) => marks.some(({ origin, id }) => origin === one.origin && id !== one.id);

/** The whole pixels a box touches on a page drawn at this size. Rounded outward, so it never covers less than it showed. */
export function pixelRect({ x, y, w, h }: Place, width: number, height: number): Place {
  const [left, top] = [Math.max(0, Math.floor(x * width)), Math.max(0, Math.floor(y * height))];
  const [right, bottom] = [Math.min(Math.ceil(width), Math.ceil((x + w) * width)), Math.min(Math.ceil(height), Math.ceil((y + h) * height))];
  return { x: left, y: top, w: right - left, h: bottom - top };
}

export const redactedName = (name: string) => `${name.replace(/\.pdf$/i, "") || "document"}-redacted.pdf`;
