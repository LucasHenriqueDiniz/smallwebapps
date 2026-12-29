/**
 * What the history says about each channel: when it first appears, when it was
 * last opened, and which ones stopped for months and came back.
 *
 * Every function expects the entries in time order.
 */
import { UNKNOWN_CHANNEL } from "./history";
import { ranked, type Ranked, type StampedEntry } from "./recap";

const COMEBACK_GAP_DAYS = 180;
const COMEBACK_MIN_SIDE = 5;
const QUIET_DAYS = 365;
const QUIET_MIN_VIEWS = 20;

export type ChannelStats = {
  channel: string;
  views: StampedEntry[];
};

export type Comeback = {
  channel: string;
  before: number;
  after: number;
  leftOn: number;
  backOn: number;
  gapDays: number;
};

export const monthIndex = ({ local }: StampedEntry) => local.year * 12 + local.month;

/** Channels by number of views, most first. Views without a channel are left out. */
export function byChannel(stamped: readonly StampedEntry[]): ChannelStats[] {
  const views = new Map<string, StampedEntry[]>();
  for (const item of stamped) {
    const { channel } = item.entry;
    if (channel === UNKNOWN_CHANNEL) continue;
    const list = views.get(channel);
    if (list) list.push(item);
    else views.set(channel, [item]);
  }
  return [...views]
    .map(([channel, list]) => ({ channel, views: list }))
    .sort((a, b) => b.views.length - a.views.length || (a.channel < b.channel ? -1 : 1));
}

/** The channel's most opened videos, by link, under their latest title. */
export function topVideosOf({ views }: ChannelStats, limit: number): (Ranked & { url: string })[] {
  const titles = new Map<string, string>();
  const counts = new Map<string, number>();
  for (const { entry } of views) {
    if (!entry.url) continue;
    titles.set(entry.url, entry.title);
    counts.set(entry.url, (counts.get(entry.url) ?? 0) + 1);
  }
  return ranked(counts, limit).map(({ label, count }) => ({ url: label, label: titles.get(label) ?? label, count }));
}

function longestBreak(views: readonly StampedEntry[]): { index: number; days: number } {
  let best = { index: 0, days: 0 };
  for (let index = 1; index < views.length; index += 1) {
    const days = views[index].local.day - views[index - 1].local.day;
    if (days > best.days) best = { index, days };
  }
  return best;
}

/** Channels left alone for six months or more, with at least five views on each side. */
export function comebacks(channels: readonly ChannelStats[], limit: number): Comeback[] {
  return channels
    .flatMap(({ channel, views }) => {
      const { index, days } = longestBreak(views);
      const after = views.length - index;
      if (days < COMEBACK_GAP_DAYS || index < COMEBACK_MIN_SIDE || after < COMEBACK_MIN_SIDE) return [];
      return [{ channel, before: index, after, leftOn: views[index - 1].local.day, backOn: views[index].local.day, gapDays: days }];
    })
    .slice(0, limit);
}

/** Channels opened at least 20 times and not once in the last year of the file. */
export function wentQuiet(channels: readonly ChannelStats[], lastDay: number, limit: number): ChannelStats[] {
  return channels
    .filter(({ views }) => views.length >= QUIET_MIN_VIEWS && lastDay - views[views.length - 1].local.day > QUIET_DAYS)
    .slice(0, limit);
}

export const openedOnce = (channels: readonly ChannelStats[]) => channels.filter(({ views }) => views.length === 1).length;
