/** Single videos: how many different ones, which came back, and which were the round numbers. */
import type { StampedEntry } from "./recap";

const MILESTONES = [100, 1_000, 5_000, 10_000, 20_000, 50_000, 100_000];

export type Rewatched = {
  url: string;
  /** The latest title: creators rename videos. */
  title: string;
  channel: string;
  count: number;
  first: StampedEntry;
  last: StampedEntry;
};

export type Milestone = { number: number; view: StampedEntry };

/** The ID in a watch link, or the link itself. The same video on YouTube Music shares the ID. */
export function videoKey(url: string): string {
  return url.match(/[?&]v=([^&]+)/)?.[1] ?? url;
}

export const isMusic = ({ entry }: StampedEntry) => entry.url?.startsWith("https://music.youtube.com/") ?? false;

function groupByVideo(stamped: readonly StampedEntry[]): Map<string, StampedEntry[]> {
  const videos = new Map<string, StampedEntry[]>();
  for (const item of stamped) {
    if (!item.entry.url) continue;
    const key = videoKey(item.entry.url);
    const list = videos.get(key);
    if (list) list.push(item);
    else videos.set(key, [item]);
  }
  return videos;
}

/** Videos with a link. A removed video has none, so nothing tells two of them apart. */
export const differentVideos = (stamped: readonly StampedEntry[]) => groupByVideo(stamped).size;

export function mostRewatched(stamped: readonly StampedEntry[], limit: number): Rewatched[] {
  return [...groupByVideo(stamped).values()]
    .filter((views) => views.length > 1)
    .sort((a, b) => b.length - a.length)
    .slice(0, limit)
    .map((views) => {
      const last = views[views.length - 1];
      return {
        url: last.entry.url ?? "",
        title: last.entry.title,
        channel: last.entry.channel,
        count: views.length,
        first: views[0],
        last,
      };
    });
}

/** The first view, each round number the history reached, in order. */
export function milestones(stamped: readonly StampedEntry[]): Milestone[] {
  return [1, ...MILESTONES].flatMap((number) => {
    const view = stamped[number - 1];
    return view ? [{ number, view }] : [];
  });
}

/** What was opened on this day and month, by year, newest first. */
export function onThisDay(stamped: readonly StampedEntry[], month: number, date: number) {
  const years = new Map<number, StampedEntry[]>();
  for (const item of stamped) {
    if (item.local.month !== month || new Date(item.local.day * 86_400_000).getUTCDate() !== date) continue;
    years.set(item.local.year, [...(years.get(item.local.year) ?? []), item]);
  }
  return [...years].map(([year, views]) => ({ year, views })).sort((a, b) => b.year - a.year);
}
