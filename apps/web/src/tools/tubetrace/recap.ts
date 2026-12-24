/**
 * A recap of one calendar year of watch history.
 *
 * Years, months, weekdays and hours are read in a given IANA time zone, so the
 * same file gives the same recap in a test as in the visitor's browser, where
 * the zone is the browser's own. A view at 02:30 UTC on 1 January belongs to the
 * previous year in São Paulo, and the recap says so rather than splitting the
 * night in two.
 *
 * Counts only. Takeout records when a video was opened, not how long it played,
 * so nothing here is a duration.
 */
import { UNKNOWN_CHANNEL, type WatchEntry } from "./history";

export type LocalParts = {
  year: number;
  month: number;
  weekday: number;
  hour: number;
  minute: number;
  /** Days since 1 January 1970 on the local calendar, so two days subtract. */
  day: number;
};

export type StampedEntry = { entry: WatchEntry; local: LocalParts };

export type Ranked = { label: string; count: number };

export type YearRecap = {
  year: number;
  videos: number;
  channels: number;
  /** Views the export names no channel for. They are not in `channels` or `topChannels`. */
  withoutChannel: number;
  topChannels: Ranked[];
  rewatched: (Ranked & { url: string })[];
  busiestMonth: Ranked & { month: number };
  busiestWeekday: Ranked & { weekday: number };
  peakHour: { hour: number; count: number };
  firstVideo: WatchEntry;
};

const TOP = 5;
export const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const DAY_MS = 86_400_000;

/**
 * Local time minus UTC, in milliseconds, for any instant in one zone.
 *
 * Asking Intl once per view is what made a long history slow to open, so the
 * answer is kept per UTC day. Only the two days a year when the clocks change
 * are asked about view by view.
 */
function zoneOffset(timeZone: string): (ms: number) => number {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  });
  const ask = (ms: number) => {
    const parts: Record<string, number> = {};
    for (const { type, value } of format.formatToParts(ms)) parts[type] = Number(value);
    const local = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour % 24, parts.minute, parts.second);
    return local - Math.floor(ms / 1000) * 1000;
  };
  const known = new Map<number, number>();
  const atDay = (day: number) => {
    const offset = known.get(day) ?? ask(day * DAY_MS);
    known.set(day, offset);
    return offset;
  };
  return (ms) => {
    const day = Math.floor(ms / DAY_MS);
    const offset = atDay(day);
    return offset === atDay(day + 1) ? offset : ask(ms);
  };
}

/** Puts an entry on the calendar and the clock of one zone. */
export function stamperFor(timeZone: string): (entry: WatchEntry) => StampedEntry {
  const offsetAt = zoneOffset(timeZone);
  return (entry) => {
    const local = new Date(entry.time.getTime() + offsetAt(entry.time.getTime()));
    return {
      entry,
      local: {
        year: local.getUTCFullYear(),
        month: local.getUTCMonth(),
        weekday: local.getUTCDay(),
        hour: local.getUTCHours(),
        minute: local.getUTCMinutes(),
        day: Math.floor(local.getTime() / DAY_MS),
      },
    };
  };
}

export const stampEntries = (entries: readonly WatchEntry[], timeZone: string): StampedEntry[] => entries.map(stamperFor(timeZone));

/** Every year with at least one view, newest first. */
export function yearsIn(stamped: readonly StampedEntry[]): number[] {
  return [...new Set(stamped.map(({ local }) => local.year))].sort((a, b) => b - a);
}

export function ranked(counts: Map<string, number>, limit: number): Ranked[] {
  return [...counts]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || (a.label < b.label ? -1 : a.label > b.label ? 1 : 0))
    .slice(0, limit);
}

/** Index of the largest bucket; the earliest wins a tie. */
export function peak(buckets: number[]): number {
  return buckets.reduce((best, count, index) => (count > buckets[best] ? index : best), 0);
}

export function recapForYear(stamped: readonly StampedEntry[], year: number): YearRecap | null {
  const inYear = stamped.filter(({ local }) => local.year === year);
  if (inYear.length === 0) return null;

  const channels = new Map<string, number>();
  let withoutChannel = 0;
  // A video keeps its most recent title: creators rename videos, and the
  // latest name is the one a viewer recognises.
  const views = new Map<string, { title: string; latest: Date; count: number }>();
  const months = new Array(12).fill(0);
  const weekdays = new Array(7).fill(0);
  const hours = new Array(24).fill(0);
  let first = inYear[0].entry;

  for (const { entry, local } of inYear) {
    if (entry.channel === UNKNOWN_CHANNEL) withoutChannel += 1;
    else channels.set(entry.channel, (channels.get(entry.channel) ?? 0) + 1);
    if (entry.url) {
      const seen = views.get(entry.url);
      const newer = !seen || entry.time > seen.latest;
      views.set(entry.url, {
        title: newer ? entry.title : seen.title,
        latest: newer ? entry.time : seen.latest,
        count: (seen?.count ?? 0) + 1,
      });
    }
    months[local.month] += 1;
    weekdays[local.weekday] += 1;
    hours[local.hour] += 1;
    if (entry.time < first.time) first = entry;
  }

  const rewatched = [...views]
    .filter(([, { count }]) => count > 1)
    .map(([url, { title, count }]) => ({ url, label: title, count }))
    .sort((a, b) => b.count - a.count || (a.label < b.label ? -1 : a.label > b.label ? 1 : 0))
    .slice(0, TOP);

  const month = peak(months);
  const weekday = peak(weekdays);
  const hour = peak(hours);

  return {
    year,
    videos: inYear.length,
    channels: channels.size,
    withoutChannel,
    topChannels: ranked(channels, TOP),
    rewatched,
    busiestMonth: { month, label: MONTH_NAMES[month], count: months[month] },
    busiestWeekday: { weekday, label: WEEKDAY_NAMES[weekday], count: weekdays[weekday] },
    peakHour: { hour, count: hours[hour] },
    firstVideo: first,
  };
}
