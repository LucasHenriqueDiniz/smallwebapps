/** What goes on the picture to save. */
import type { History } from "./history";
import { rankOf, type Row } from "./rank";
import { msOf, type Scope } from "./scope";

/** "2024", or "2019 to 2026", from the plays that add to the picture and no others. */
function titleOf(history: History, scope: Scope): string {
  if (scope.year !== null) return String(scope.year);
  const years = scope.plays.filter((i) => history.ms[i] > 0);
  const [first, last] = [history.year[years[0]], history.year[years[years.length - 1]]];
  return first === last ? String(first) : `${first} to ${last}`;
}

const ON_POSTER = 5;

export type PosterData = {
  title: string;
  ms: number;
  artists: Row[];
  songs: Row[];
  /** Time in each month of the year, January first, every year added up. */
  months: number[];
};

export function posterData(history: History, scope: Scope): PosterData | null {
  const artists = rankOf(history, scope.plays, "artists", "time").slice(0, ON_POSTER);
  if (artists.length === 0) return null;
  const months = new Array<number>(12).fill(0);
  for (const i of scope.plays) months[history.month[i]] += history.ms[i];
  return { title: titleOf(history, scope), ms: msOf(history, scope.plays), artists, songs: rankOf(history, scope.plays, "songs", "time").slice(0, ON_POSTER), months };
}
