/**
 * How the report writes numbers, days and hours.
 *
 * Days and months are the plain integers of the stamped entries, already in the
 * visitor's zone, so they are formatted as UTC and never shift again.
 */
import { dateOfDay } from "../calendar";
import type { LocalParts } from "../recap";

const inUtc = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" });
const dayFormat = inUtc({ year: "numeric", month: "short", day: "numeric" });
const weekdayFormat = inUtc({ weekday: "short", year: "numeric", month: "short", day: "numeric" });
const shortDayFormat = inUtc({ month: "short", day: "numeric" });
const monthFormat = inUtc({ month: "short", year: "numeric" });

export const number = (value: number) => value.toLocaleString("en-US");
export const count = (value: number, one: string, many = `${one}s`) => `${number(value)} ${value === 1 ? one : many}`;

export const day = (value: number) => dayFormat.format(dateOfDay(value));
export const dayWithWeekday = (value: number) => weekdayFormat.format(dateOfDay(value));

/** "Aug 7 to Aug 20, 2023", with the first year only when the two differ. */
export function daySpan(from: number, to: number): string {
  if (from === to) return day(from);
  const sameYear = dateOfDay(from).getUTCFullYear() === dateOfDay(to).getUTCFullYear();
  return `${sameYear ? shortDayFormat.format(dateOfDay(from)) : day(from)} to ${day(to)}`;
}

const dateOfMonth = (value: number) => new Date(Date.UTC(Math.floor(value / 12), value % 12, 1));
export const month = (value: number) => monthFormat.format(dateOfMonth(value));
export const monthSpan = (from: number, to: number) => (from === to ? month(from) : `${month(from)} to ${month(to)}`);

/** "9 pm". */
export const hour = (value: number) => `${value % 12 || 12} ${value < 12 ? "am" : "pm"}`;
/** "9:04 pm". */
export const clockTime = ({ hour: h, minute }: LocalParts) =>
  `${h % 12 || 12}:${String(minute).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;

export function percent(part: number, whole: number): string {
  if (whole === 0 || part === 0) return "0%";
  const value = (part / whole) * 100;
  return value < 1 ? "under 1%" : `${Math.round(value)}%`;
}

export function duration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

/** A break between two days, in the unit a person would say it in. */
export function gap(days: number): string {
  const months = Math.round(days / 30.4);
  if (months < 24) return count(months, "month");
  const years = days / 365.25;
  return `${years.toFixed(1).replace(".0", "")} years`;
}

export const ordinal = (value: number) => (value === 1 ? "First" : `${number(value)}th`);
