/**
 * Calendar dates from `<input type="date">`, with no time and no zone.
 *
 * `new Date("1990-06-15")` is midnight UTC, so local getters read it as the 14th
 * anywhere west of Greenwich. Here a date is always midnight UTC and is read
 * back with the `getUTC*` getters, which also keeps daylight saving out of the
 * day counts.
 */

const DAY_MS = 86_400_000;

const pad = (value: number) => String(value).padStart(2, "0");

/** Today on the visitor's own calendar, as a date input writes it: "2026-03-09". */
export function todayInputValue(now = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** The visitor's own clock, as a datetime-local input writes it: "2026-03-09T21:30". */
export function nowInputValue(now = new Date()): string {
  return `${todayInputValue(now)}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

export function parseCalendarDate(value: string): Date | null {
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function daysBetween(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}

/** `months` later, on the last day of that month when it is shorter: 31 Jan + 1 is 28 or 29 Feb. */
export function addMonths(date: Date, months: number): Date {
  // `setUTCMonth`, not `Date.UTC`: that one reads the year 20 as 1920, and a date
  // input passes through the year 20 while 2020 is being typed.
  const result = new Date(date);
  result.setUTCMonth(result.getUTCMonth() + months + 1, 0); // last day of the target month
  result.setUTCDate(Math.min(date.getUTCDate(), result.getUTCDate()));
  return result;
}

/** Whole years and months from `from` to a later `to`, then the days left over. */
export function calendarDiff(from: Date, to: Date): { years: number; months: number; days: number } {
  let months = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + to.getUTCMonth() - from.getUTCMonth();
  if (addMonths(from, months) > to) months--;
  return { years: Math.floor(months / 12), months: months % 12, days: daysBetween(addMonths(from, months), to) };
}
