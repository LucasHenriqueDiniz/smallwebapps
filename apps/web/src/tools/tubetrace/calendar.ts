/**
 * The history day by day: how many videos each day holds, the longest run of
 * days with one, the longest stretch without, and the grids the calendar draws.
 *
 * A day here is a calendar day in the zone the entries were stamped in, counted
 * from 1 January 1970, so arithmetic on days never meets a clock change.
 */
import type { StampedEntry } from "./recap";

const DAY_MS = 86_400_000;
const LEVELS = 4;

export type DaySpan = { from: number; to: number; days: number };

/** One square of the calendar. `from` and `to` are the same day on a year's grid. */
export type Cell = { column: number; row: number; from: number; to: number; count: number };

export type Grid = {
  rows: string[];
  columns: number;
  cells: Cell[];
  /** The smallest count of each shade, faintest first. */
  steps: number[];
};

export const dayOf = (year: number, month: number, date: number) => Date.UTC(year, month, date) / DAY_MS;
export const dateOfDay = (day: number) => new Date(day * DAY_MS);

export function countByDay(stamped: readonly StampedEntry[]): Map<number, number> {
  const counts = new Map<number, number>();
  for (const { local } of stamped) counts.set(local.day, (counts.get(local.day) ?? 0) + 1);
  return counts;
}

const sortedDays = (counts: Map<number, number>) => [...counts.keys()].sort((a, b) => a - b);

/** The longest run of days in a row with at least one view; the earliest wins a tie. */
export function longestStreak(counts: Map<number, number>): DaySpan | null {
  let best: DaySpan | null = null;
  let from = Number.NaN;
  let previous = Number.NaN;
  for (const day of sortedDays(counts)) {
    if (day !== previous + 1) from = day;
    previous = day;
    const days = day - from + 1;
    if (!best || days > best.days) best = { from, to: day, days };
  }
  return best;
}

/** The longest run of days without a view, between the first day and the last. */
export function longestSilence(counts: Map<number, number>): DaySpan | null {
  let best: DaySpan | null = null;
  let previous = Number.NaN;
  for (const day of sortedDays(counts)) {
    const days = day - previous - 1;
    if (days > (best?.days ?? 0)) best = { from: previous + 1, to: day - 1, days };
    previous = day;
  }
  return best;
}

export function busiestDay(counts: Map<number, number>): { day: number; count: number } | null {
  let best: { day: number; count: number } | null = null;
  for (const day of sortedDays(counts)) {
    const count = counts.get(day) ?? 0;
    if (!best || count > best.count) best = { day, count };
  }
  return best;
}

/**
 * Where each shade starts. The squares are split into four groups of about the
 * same size rather than four equal slices of the maximum: one marathon day would
 * otherwise push every ordinary day into the faintest shade.
 */
export function shadeSteps(counts: readonly number[]): number[] {
  const sorted = counts.filter((count) => count > 0).sort((a, b) => a - b);
  if (sorted.length === 0) return [];
  const steps = Array.from({ length: LEVELS }, (_, level) => sorted[Math.floor((level * sorted.length) / LEVELS)]);
  return [...new Set([1, ...steps.slice(1)])];
}

/** 0 for nothing, then 1 up to the number of steps. */
export function shadeOf(count: number, steps: readonly number[]): number {
  return count === 0 ? 0 : steps.filter((step) => count >= step).length;
}

const withSteps = (rows: string[], columns: number, cells: Cell[]): Grid => ({
  rows,
  columns,
  cells,
  steps: shadeSteps(cells.map(({ count }) => count)),
});

/** One year, a column per week and a row per weekday, Sunday on top. */
export function yearGrid(counts: Map<number, number>, year: number): Grid {
  const first = dayOf(year, 0, 1);
  const last = dayOf(year, 11, 31);
  const lead = dateOfDay(first).getUTCDay();
  const cells: Cell[] = [];
  for (let day = first; day <= last; day += 1) {
    const slot = day - first + lead;
    cells.push({ column: Math.floor(slot / 7), row: slot % 7, from: day, to: day, count: counts.get(day) ?? 0 });
  }
  const columns = Math.floor((last - first + lead) / 7) + 1;
  return withSteps(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], columns, cells);
}

/** Every year of the file, a row per year, newest on top, and a column per seven days. */
export function historyGrid(counts: Map<number, number>, years: readonly number[]): Grid {
  const cells: Cell[] = [];
  years.forEach((year, row) => {
    const first = dayOf(year, 0, 1);
    const last = dayOf(year, 11, 31);
    for (let from = first, column = 0; from <= last; from += 7, column += 1) {
      const to = Math.min(from + 6, last);
      let count = 0;
      for (let day = from; day <= to; day += 1) count += counts.get(day) ?? 0;
      cells.push({ column, row, from, to, count });
    }
  });
  return withSteps(years.map(String), 53, cells);
}
