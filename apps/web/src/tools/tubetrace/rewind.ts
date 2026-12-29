/** What the posters of a year say. Everything is a count of videos opened, never time watched. */
import { byChannel, type ChannelStats } from "./channels";
import type { StampedEntry } from "./recap";
import { marathons, type Sitting } from "./sittings";
import { mostRewatched, type Rewatched } from "./videos";

const TOP = 5;
/** A year with fewer videos than this has barely started, when an older one is fuller. */
const TOO_NEW = 50;
const WEEK_DAYS = 7;
const DAY_MS = 86_400_000;

export type Column = { label: string; bars: number[] };

export type Rewind = {
  views: number;
  channels: number;
  top: ChannelStats[];
  /** Channels never opened before this year. In the first year of a file, and over every year, simply all of them. */
  crowd: { names: string[]; areNew: boolean };
  again: Rewatched | null;
  marathon: Sitting | null;
  first: StampedEntry;
  /** A bar a day in a column a month; over every year, a bar a week in a column a year. */
  columns: Column[];
  daysWithVideo: number;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
const dayOfMonth = ({ local }: StampedEntry) => new Date(local.day * DAY_MS).getUTCDate();
const dayOfYear = ({ local }: StampedEntry) => local.day - Date.UTC(local.year, 0, 1) / DAY_MS;

function monthColumns(stamped: readonly StampedEntry[], year: number): Column[] {
  const columns = MONTHS.map((label, month) => ({ label, bars: new Array<number>(daysIn(year, month)).fill(0) }));
  for (const item of stamped) columns[item.local.month].bars[dayOfMonth(item) - 1] += 1;
  return columns;
}

function yearColumns(stamped: readonly StampedEntry[]): Column[] {
  const from = stamped[0].local.year;
  const length = stamped[stamped.length - 1].local.year - from + 1;
  const columns = Array.from({ length }, (_, i) => ({ label: String(from + i), bars: new Array<number>(53).fill(0) }));
  for (const item of stamped) columns[item.local.year - from].bars[Math.floor(dayOfYear(item) / WEEK_DAYS)] += 1;
  return columns;
}

function crowdOf(channels: readonly ChannelStats[], whole: readonly ChannelStats[], year: number | null, firstYear: number): Rewind["crowd"] {
  if (year !== null && year !== firstYear) {
    const seenBefore = new Set(whole.filter(({ views }) => views[0].local.year < year).map(({ channel }) => channel));
    const names = channels.filter(({ channel }) => !seenBefore.has(channel)).map(({ channel }) => channel);
    if (names.length > 0) return { names, areNew: true };
  }
  return { names: channels.map(({ channel }) => channel), areNew: false };
}

/** `stamped` is the year, or the whole file when `year` is null; `whole` ranks every channel of the file. */
export function rewindOf(stamped: readonly StampedEntry[], whole: readonly ChannelStats[], year: number | null, firstYear: number): Rewind {
  const channels = byChannel(stamped);
  return {
    views: stamped.length,
    channels: channels.length,
    top: channels.slice(0, TOP),
    crowd: crowdOf(channels, whole, year, firstYear),
    again: mostRewatched(stamped, 1)[0] ?? null,
    marathon: marathons(stamped, 1)[0] ?? null,
    first: stamped[0],
    columns: year === null ? yearColumns(stamped) : monthColumns(stamped, year),
    daysWithVideo: new Set(stamped.map(({ local }) => local.day)).size,
  };
}

/** The year to open on: the newest, unless it is only a few videos old and the one before says more. */
export function openingYear(stamped: readonly StampedEntry[], years: readonly number[]): number | null {
  const [newest, before] = years;
  if (before === undefined) return newest ?? null;
  const viewsIn = (year: number) => stamped.reduce((sum, { local }) => sum + (local.year === year ? 1 : 0), 0);
  const recent = viewsIn(newest);
  return recent < TOO_NEW && viewsIn(before) > recent ? before : newest;
}
