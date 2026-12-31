/** What goes on the picture to save. */
import type { History } from "./history";
import { rankOf, type Row } from "./rank";
import { msOf, type Scope } from "./scope";

const ON_POSTER = 5;

export type PosterData = {
  title: string;
  ms: number;
  artists: Row[];
  songs: Row[];
  /** Time in each month of the year, January first, every year added up. */
  months: number[];
};

export function posterData(history: History, scope: Scope, title: string): PosterData | null {
  const artists = rankOf(history, scope.plays, "artists", "time").slice(0, ON_POSTER);
  if (artists.length === 0) return null;
  const months = new Array<number>(12).fill(0);
  for (const i of scope.plays) months[history.month[i]] += history.ms[i];
  return { title, ms: msOf(history, scope.plays), artists, songs: rankOf(history, scope.plays, "songs", "time").slice(0, ON_POSTER), months };
}
