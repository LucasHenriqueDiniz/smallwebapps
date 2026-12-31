/**
 * What only the long export can tell, since it goes back to the first day and
 * says how each play ended.
 */
import { PRIVATE, SKIP, SONG, type History } from "./history";
import { COUNTS_MS } from "./record";

/** Fewer than this is not a habit. */
const FEW_SKIPS = 5;
/** An artist has to have been played this often to be missed. */
export const MANY_PLAYS = 30;
const LEFT_DAYS = 365;

const isSong = (history: History, i: number) => history.kind[i] === SONG;
const isCounted = (history: History, i: number) => isSong(history, i) && history.ms[i] >= COUNTS_MS;

/** The key with the highest count; the first to get there wins a tie. */
function highest<K>(counts: Map<K, number>): [K, number] | null {
  let best: [K, number] | null = null;
  for (const entry of counts) if (!best || entry[1] > best[1]) best = entry;
  return best;
}

export type SongCount = { item: number; times: number };
export type DayRecord = SongCount & { day: number };

export function mostInADay(history: History, plays: Int32Array): DayRecord | null {
  // One number for a song on a day, since two hundred thousand strings are slow to build.
  const songs = history.items.length;
  const counts = new Map<number, number>();
  for (const i of plays) {
    if (!isCounted(history, i)) continue;
    const key = history.day[i] * songs + history.item[i];
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const best = highest(counts);
  if (!best || best[1] < 2) return null;
  return { day: Math.floor(best[0] / songs), item: best[0] % songs, times: best[1] };
}

export function mostSkipped(history: History, plays: Int32Array): SongCount | null {
  const counts = new Map<number, number>();
  for (const i of plays) {
    if (!isSong(history, i) || !(history.flags[i] & SKIP)) continue;
    counts.set(history.item[i], (counts.get(history.item[i]) ?? 0) + 1);
  }
  const best = highest(counts);
  return best && best[1] >= FEW_SKIPS ? { item: best[0], times: best[1] } : null;
}

export type Left = { artist: number; plays: number; lastDay: number };
type Seen = Left & { heardDay: number };

/**
 * Artists played often and then not once, not even for a second, in the twelve
 * months up to the last play of `year`, or of the whole history. A private play
 * that is not counted still keeps an artist off the list, and does nothing else:
 * no date, count or reference day comes from it.
 */
export function leftBehind(history: History, year: number | null, withPrivate: boolean): Left[] {
  const artists = new Map<number, Seen>();
  let latest = 0;
  for (let i = 0; i < history.count; i++) {
    if (year !== null && history.year[i] > year) break;
    const shows = withPrivate || !(history.flags[i] & PRIVATE);
    if (shows) latest = history.day[i];
    if (!isSong(history, i)) continue;
    const artist = history.items[history.item[i]].by;
    let seen = artists.get(artist);
    if (!seen) artists.set(artist, (seen = { artist, plays: 0, lastDay: 0, heardDay: 0 }));
    seen.heardDay = history.day[i];
    if (!shows) continue;
    seen.lastDay = history.day[i];
    if (history.ms[i] >= COUNTS_MS) seen.plays++;
  }
  return [...artists.values()]
    .filter(({ artist, plays, heardDay }) => history.names[artist] && plays >= MANY_PLAYS && latest - heardDay >= LEFT_DAYS)
    .sort((a, b) => b.plays - a.plays)
    .map(({ artist, plays, lastDay }) => ({ artist, plays, lastDay }));
}

/** The first day each of these songs was heard. */
export function firstHeard(history: History, plays: Int32Array, songs: readonly number[]): Map<number, number> {
  const wanted = new Set(songs);
  const first = new Map<number, number>();
  for (const i of plays) {
    const item = history.item[i];
    if (wanted.has(item) && !first.has(item)) first.set(item, history.day[i]);
  }
  return first;
}
