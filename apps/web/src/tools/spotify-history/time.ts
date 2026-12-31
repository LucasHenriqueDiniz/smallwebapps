/** When the listening happened: month by month, and hour by hour of the week. */
import type { History } from "./history";

export type Month = { year: number; month: number; ms: number };

/** Every month of the year, or every month from the first play to the last. */
export function monthsOf(history: History, plays: Int32Array, year: number | null): Month[] {
  const totals = new Map<number, number>();
  for (const i of plays) {
    const at = history.year[i] * 12 + history.month[i];
    totals.set(at, (totals.get(at) ?? 0) + history.ms[i]);
  }
  if (totals.size === 0) return [];
  const seen = [...totals.keys()];
  const from = year === null ? seen.reduce((a, b) => Math.min(a, b)) : year * 12;
  const to = year === null ? seen.reduce((a, b) => Math.max(a, b)) : year * 12 + 11;
  return Array.from({ length: to - from + 1 }, (_, n) => {
    const at = from + n;
    return { year: Math.floor(at / 12), month: at % 12, ms: totals.get(at) ?? 0 };
  });
}

/** Milliseconds by weekday, Monday first, and hour. */
export function weekOf(history: History, plays: Int32Array): number[][] {
  const week = Array.from({ length: 7 }, () => new Array<number>(24).fill(0));
  for (const i of plays) week[history.weekday[i]][history.hour[i]] += history.ms[i];
  return week;
}
