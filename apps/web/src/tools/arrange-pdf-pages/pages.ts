/** The list of pages being arranged, and every change that can be made to it. */

/** `source` is the file it came from and `page` its number there. `turn` counts quarter turns, and keeps counting so it spins one way. */
export type Sheet = { id: number; source: number; page: number; turn: number };
export type History = { now: Sheet[]; past: Sheet[][] };

const UNDO_STEPS = 100;

export const EMPTY: History = { now: [], past: [] };

/** A change that changed nothing is not a step to undo. */
export function change({ now, past }: History, next: Sheet[]): History {
  const isSame = next.length === now.length && next.every((sheet, i) => sheet === now[i]);
  return isSame ? { now, past } : { now: next, past: [...past, now].slice(-UNDO_STEPS) };
}

export const undo = (history: History): History => (history.past.length === 0 ? history : { now: history.past[history.past.length - 1], past: history.past.slice(0, -1) });

/** Takes these pages out and puts them back together, in the order they were, so that the first of them lands at `to`. */
export function moved(list: readonly Sheet[], ids: ReadonlySet<number>, to: number): Sheet[] {
  const taken = list.filter(({ id }) => ids.has(id));
  const left = list.filter(({ id }) => !ids.has(id));
  const at = Math.min(left.length, Math.max(0, to));
  return [...left.slice(0, at), ...taken, ...left.slice(at)];
}

/** One or several places earlier or later. */
export function stepped(list: readonly Sheet[], ids: ReadonlySet<number>, by: number): Sheet[] {
  const first = list.findIndex(({ id }) => ids.has(id));
  // Every page before the first taken one stays, so its place among those left is its place in the list.
  return first < 0 ? [...list] : moved(list, ids, first + by);
}

export const turned = (list: readonly Sheet[], ids: ReadonlySet<number>): Sheet[] => list.map((sheet) => (ids.has(sheet.id) ? { ...sheet, turn: sheet.turn + 1 } : sheet));
export const without = (list: readonly Sheet[], ids: ReadonlySet<number>): Sheet[] => list.filter(({ id }) => !ids.has(id));
export const only = (list: readonly Sheet[], ids: ReadonlySet<number>): Sheet[] => list.filter(({ id }) => ids.has(id));

/** Every page from one to the other, both ends included, in whichever order they are given. */
export function between(list: readonly Sheet[], one: number, other: number): number[] {
  const [a, b] = [one, other].map((id) => list.findIndex((sheet) => sheet.id === id)).sort((x, y) => x - y);
  return a < 0 ? [other] : list.slice(a, b + 1).map(({ id }) => id);
}

const ENDINGS: Record<string, string> = { one: "st", two: "nd", few: "rd", other: "th" };
const ordinals = new Intl.PluralRules("en", { type: "ordinal" });
export const ordinal = (number: number) => `${number}${ENDINGS[ordinals.select(number)]}`;

export const counted = (count: number) => `${count} ${count === 1 ? "page" : "pages"}`;
