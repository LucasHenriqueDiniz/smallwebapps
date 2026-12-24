/**
 * Sittings: videos opened one after another with less than half an hour between
 * one and the next. The longest are the marathons.
 *
 * A sitting's length is the time from the first video opened to the last one
 * opened. It is not time watched: the file does not say when a video stopped.
 */
import { UNKNOWN_CHANNEL } from "./history";
import { ranked, type Ranked, type StampedEntry } from "./recap";

export const MAX_PAUSE_MINUTES = 30;
const MINUTE_MS = 60_000;

export type Sitting = {
  views: StampedEntry[];
  minutes: number;
  topChannel: Ranked | null;
};

export type ChannelRun = { channel: string; views: StampedEntry[] };

const minutesBetween = (a: StampedEntry, b: StampedEntry) =>
  (b.entry.time.getTime() - a.entry.time.getTime()) / MINUTE_MS;

/** Splits entries, in time order, wherever `breaks` says two neighbours do not belong together. */
function split(stamped: readonly StampedEntry[], breaks: (a: StampedEntry, b: StampedEntry) => boolean) {
  const groups: StampedEntry[][] = [];
  stamped.forEach((item, index) => {
    if (index === 0 || breaks(stamped[index - 1], item)) groups.push([item]);
    else groups[groups.length - 1].push(item);
  });
  return groups;
}

function topChannelOf(views: readonly StampedEntry[]): Ranked | null {
  const counts = new Map<string, number>();
  for (const { entry } of views) {
    if (entry.channel !== UNKNOWN_CHANNEL) counts.set(entry.channel, (counts.get(entry.channel) ?? 0) + 1);
  }
  return ranked(counts, 1)[0] ?? null;
}

export function marathons(stamped: readonly StampedEntry[], limit: number): Sitting[] {
  return split(stamped, (a, b) => minutesBetween(a, b) >= MAX_PAUSE_MINUTES)
    .filter((views) => views.length > 1)
    .sort((a, b) => b.length - a.length)
    .slice(0, limit)
    .map((views) => ({
      views,
      minutes: Math.round(minutesBetween(views[0], views[views.length - 1])),
      topChannel: topChannelOf(views),
    }));
}

/** The most videos in a row from one channel with nothing else opened in between. */
export function longestChannelRun(stamped: readonly StampedEntry[]): ChannelRun | null {
  const runs = split(stamped, (a, b) => a.entry.channel !== b.entry.channel).filter(
    ([first]) => first.entry.channel !== UNKNOWN_CHANNEL,
  );
  const best = runs.reduce<StampedEntry[]>((longest, run) => (run.length > longest.length ? run : longest), []);
  return best.length > 1 ? { channel: best[0].entry.channel, views: best } : null;
}
