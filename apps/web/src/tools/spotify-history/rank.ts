/** Who was heard most: artists, songs, albums and podcasts, by time or by plays. */
import { EPISODE, SONG, type History } from "./history";
import { COUNTS_MS } from "./record";

export type List = "artists" | "songs" | "albums" | "shows";
export type Measure = "time" | "plays";

export type Row = {
  /** The index of the artist, song or album in the history. */
  id: number;
  name: string;
  /** Empty for artists and podcasts. */
  by: string;
  plays: number;
  ms: number;
};

const idOf: Record<List, (history: History, i: number) => number> = {
  artists: (history, i) => (history.kind[i] === SONG ? history.items[history.item[i]].by : -1),
  songs: (history, i) => (history.kind[i] === SONG ? history.item[i] : -1),
  albums: (history, i) => (history.kind[i] === SONG ? history.album[i] : -1),
  shows: (history, i) => (history.kind[i] === EPISODE ? history.items[history.item[i]].by : -1),
};

function named(history: History, list: List, id: number): { name: string; by: string } {
  if (list === "artists" || list === "shows") return { name: history.names[id], by: "" };
  const { title, by } = (list === "songs" ? history.items : history.albums)[id];
  return { name: title, by: history.names[by] };
}

const collator = new Intl.Collator("en");

/** Ties on the measure go to the other measure, then to the alphabet. */
function order(measure: Measure) {
  const [first, second] = measure === "time" ? (["ms", "plays"] as const) : (["plays", "ms"] as const);
  return (a: Row, b: Row) => b[first] - a[first] || b[second] - a[second] || collator.compare(a.name, b.name) || collator.compare(a.by, b.by);
}

export function rankOf(history: History, plays: Int32Array, list: List, measure: Measure): Row[] {
  const rows = new Map<number, Row>();
  for (const i of plays) {
    const id = idOf[list](history, i);
    if (id < 0) continue;
    let row = rows.get(id);
    if (!row) rows.set(id, (row = { id, ...named(history, list, id), plays: 0, ms: 0 }));
    row.ms += history.ms[i];
    if (history.ms[i] >= COUNTS_MS) row.plays++;
  }
  // Never played long enough to count is not on the list, so it is as long as the numbers above it say.
  return [...rows.values()].filter((row) => row.plays > 0 && row.name).sort(order(measure));
}

const EVERY_LIST: readonly List[] = ["artists", "songs", "albums", "shows"];

/** The lists with at least one place in them, in the order they are offered. */
export function listsIn(history: History, plays: Int32Array): List[] {
  return EVERY_LIST.filter((list) => plays.some((i) => {
    const id = history.ms[i] >= COUNTS_MS ? idOf[list](history, i) : -1;
    return id >= 0 && named(history, list, id).name !== "";
  }));
}

const plain = (value: string) => value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();

/** The rows with what was typed in their name or artist, each with its place in the whole list. */
export function found(rows: readonly Row[], typed: string): { row: Row; place: number }[] {
  const wanted = plain(typed.trim());
  const placed = rows.map((row, i) => ({ row, place: i + 1 }));
  return wanted ? placed.filter(({ row }) => plain(`${row.name}\n${row.by}`).includes(wanted)) : placed;
}
