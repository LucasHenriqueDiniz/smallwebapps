/**
 * A history as columns: two hundred thousand plays in a few arrays that pass
 * from the worker to the page at no cost. The calendar is the reader's own, so
 * each play gets its year, month, day and hour here, once.
 */
import type { Kind, Play } from "./record";

export const KINDS: readonly Kind[] = ["song", "episode", "audiobook", "video", "unnamed"];
export const [SONG, EPISODE, AUDIOBOOK, VIDEO, UNNAMED] = [0, 1, 2, 3, 4];
export const [PRIVATE, SKIP, EXTENDED] = [1, 2, 4];

/** A song, an episode or an album: its title, and the index of who it is by. */
export type Item = { title: string; by: number };

export type History = {
  count: number;
  /** Oldest first. */
  end: Float64Array;
  ms: Uint32Array;
  /** Into `items`, or -1 for a play with no name. */
  item: Int32Array;
  /** Into `albums`, or -1. */
  album: Int32Array;
  kind: Uint8Array;
  flags: Uint8Array;
  year: Uint16Array;
  /** From 0. */
  month: Uint8Array;
  /** From 0 for Monday. */
  weekday: Uint8Array;
  hour: Uint8Array;
  /** Days since 1970 on the reader's calendar. */
  day: Int32Array;
  items: Item[];
  albums: Item[];
  /** Artists, shows and books. */
  names: string[];
};

const DAY_MS = 86_400_000;

/** Numbers things as they are first seen. */
function numbering<T>(list: T[]) {
  const seen = new Map<string, number>();
  return (key: string, make: () => T) => {
    let index = seen.get(key);
    if (index === undefined) {
      index = list.push(make()) - 1;
      seen.set(key, index);
    }
    return index;
  };
}

function empty(count: number): History {
  return {
    count,
    end: new Float64Array(count), ms: new Uint32Array(count), item: new Int32Array(count), album: new Int32Array(count),
    kind: new Uint8Array(count), flags: new Uint8Array(count),
    year: new Uint16Array(count), month: new Uint8Array(count), weekday: new Uint8Array(count), hour: new Uint8Array(count), day: new Int32Array(count),
    items: [], albums: [], names: [],
  };
}

function place(history: History, i: number, end: number) {
  const at = new Date(end);
  const [year, month, date] = [at.getFullYear(), at.getMonth(), at.getDate()];
  history.year[i] = year;
  history.month[i] = month;
  history.hour[i] = at.getHours();
  history.weekday[i] = (at.getDay() + 6) % 7;
  history.day[i] = Date.UTC(year, month, date) / DAY_MS;
}

/** `plays` come oldest first. */
export function buildHistory(plays: readonly Play[]): History {
  const history = empty(plays.length);
  const nameAt = numbering(history.names);
  const itemAt = numbering(history.items);
  const albumAt = numbering(history.albums);
  plays.forEach((play, i) => {
    const kind = KINDS.indexOf(play.kind);
    const by = play.title ? nameAt(play.by, () => play.by) : -1;
    history.end[i] = play.end;
    history.ms[i] = play.ms;
    history.kind[i] = kind;
    history.flags[i] = (play.isPrivate ? PRIVATE : 0) | (play.isSkip ? SKIP : 0) | (play.isExtended ? EXTENDED : 0);
    history.item[i] = play.title ? itemAt(`${kind}\n${by}\n${play.title}`, () => ({ title: play.title, by })) : -1;
    history.album[i] = play.album ? albumAt(`${by}\n${play.album}`, () => ({ title: play.album, by })) : -1;
    place(history, i, play.end);
  });
  return history;
}

/** For handing the arrays to another thread without copying them. */
export const buffersOf = (history: History) =>
  Object.values(history).flatMap((value) => (ArrayBuffer.isView(value) ? [value.buffer as ArrayBuffer] : []));
