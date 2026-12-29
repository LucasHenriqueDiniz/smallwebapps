/** Each calendar year of the file in the same terms, so any two can be set side by side. */
import { UNKNOWN_CHANNEL } from "./history";
import { readClock } from "./clock";
import { byChannel } from "./channels";
import { differentVideos } from "./videos";
import { yearsIn, type StampedEntry } from "./recap";

export type YearRow = {
  year: number;
  views: number;
  videos: number;
  channels: number;
  /** Channels that appear in the file for the first time this year. */
  newChannels: number;
  daysWithViews: number;
  topChannel: string | null;
  peakHour: number;
  peakWeekday: number;
  /** Share of the views opened between midnight and 5 am, from 0 to 1. */
  nightShare: number;
  months: number[];
};

export function readYears(stamped: readonly StampedEntry[]): YearRow[] {
  const firstYearOf = new Map<string, number>();
  for (const { entry, local } of stamped) {
    if (entry.channel !== UNKNOWN_CHANNEL && !firstYearOf.has(entry.channel)) firstYearOf.set(entry.channel, local.year);
  }

  return yearsIn(stamped).map((year) => {
    const views = stamped.filter(({ local }) => local.year === year);
    const clock = readClock(views);
    const channels = byChannel(views);
    const months = new Array<number>(12).fill(0);
    for (const { local } of views) months[local.month] += 1;
    return {
      year,
      views: views.length,
      videos: differentVideos(views),
      channels: channels.length,
      newChannels: channels.filter(({ channel }) => firstYearOf.get(channel) === year).length,
      daysWithViews: new Set(views.map(({ local }) => local.day)).size,
      topChannel: channels[0]?.channel ?? null,
      peakHour: clock.peakHour,
      peakWeekday: clock.peakWeekday,
      nightShare: clock.night / views.length,
      months,
    };
  });
}
