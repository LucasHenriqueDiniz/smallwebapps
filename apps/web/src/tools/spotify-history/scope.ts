/** The part of a history the report is about: one year or all of it, private sessions in or out. */
import { AUDIOBOOK, EPISODE, PRIVATE, SONG, UNNAMED, VIDEO, type History } from "./history";
import { COUNTS_MS } from "./record";

export type Scope = {
  year: number | null;
  /** Everything heard, oldest first. Videos are not in it. */
  plays: Int32Array;
  /** Counted apart. */
  videos: Int32Array;
};

export function scopeOf(history: History, year: number | null, withPrivate: boolean): Scope {
  const plays: number[] = [];
  const videos: number[] = [];
  for (let i = 0; i < history.count; i++) {
    if (year !== null && history.year[i] !== year) continue;
    if (!withPrivate && history.flags[i] & PRIVATE) continue;
    (history.kind[i] === VIDEO ? videos : plays).push(i);
  }
  return { year, plays: Int32Array.from(plays), videos: Int32Array.from(videos) };
}

/** The years with something that shows: a year of private sessions only is not offered while they are left out. */
export function yearsOf(history: History, whole: Scope): number[] {
  const years = new Set<number>();
  for (const plays of [whole.plays, whole.videos]) for (const i of plays) years.add(history.year[i]);
  return [...years].sort((a, b) => a - b);
}

export type Totals = {
  ms: number;
  /** Plays long enough to count, of anything with a name or without. */
  plays: number;
  songs: number;
  artists: number;
  /** Days with at least one song counted. */
  days: number;
  /** The first song counted, or null. */
  first: number | null;
};

export function totalsOf(history: History, plays: Int32Array): Totals {
  const songs = new Set<number>();
  const artists = new Set<number>();
  const days = new Set<number>();
  let [ms, counted] = [0, 0];
  let first: number | null = null;
  for (const i of plays) {
    ms += history.ms[i];
    if (history.ms[i] < COUNTS_MS) continue;
    counted++;
    if (history.kind[i] !== SONG) continue;
    songs.add(history.item[i]);
    const by = history.items[history.item[i]].by;
    if (history.names[by]) artists.add(by);
    days.add(history.day[i]);
    first ??= i;
  }
  return { ms, plays: counted, songs: songs.size, artists: artists.size, days: days.size, first };
}

export const msOf = (history: History, plays: Int32Array) => plays.reduce((sum, i) => sum + history.ms[i], 0);

/** How many plays each kind the report cannot rank has, to say so. */
export function unranked(history: History, plays: Int32Array) {
  let [books, unnamed] = [0, 0];
  for (const i of plays) {
    if (history.kind[i] === AUDIOBOOK) books += history.ms[i];
    if (history.kind[i] === UNNAMED) unnamed += 1;
  }
  return { bookMs: books, unnamed };
}

export const has = (history: History, flag: number) => history.flags.some((flags) => (flags & flag) !== 0);
export const hasEpisodes = (history: History) => history.kind.includes(EPISODE);

/** The first and last month of a year's plays, from 0, or null when the year is whole or has none. */
export function partOfYear(history: History, plays: Int32Array): [number, number] | null {
  let [from, to] = [11, 0];
  for (const i of plays) {
    from = Math.min(from, history.month[i]);
    to = Math.max(to, history.month[i]);
  }
  return from > to || (from === 0 && to === 11) ? null : [from, to];
}
