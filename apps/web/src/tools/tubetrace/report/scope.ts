/** The part of the history on screen: one year, or all of it, with what every section reads from it. */
import { byChannel, type ChannelStats } from "../channels";
import { readClock, type Clock } from "../clock";
import { WEEKDAY_NAMES, type StampedEntry } from "../recap";

export type Scope = {
  /** Null for every year in the file. */
  year: number | null;
  /** "2024", or "2021 to 2026". */
  label: string;
  stamped: StampedEntry[];
  clock: Clock & { peakWeekdayName: string };
  channels: ChannelStats[];
};

export function scopeOf(all: StampedEntry[], years: readonly number[], year: number | null): Scope {
  const stamped = year === null ? all : all.filter(({ local }) => local.year === year);
  const clock = readClock(stamped);
  const [newest, oldest] = [years[0], years[years.length - 1]];
  return {
    year,
    label: year !== null || newest === oldest ? String(year ?? newest) : `${oldest} to ${newest}`,
    stamped,
    clock: { ...clock, peakWeekdayName: WEEKDAY_NAMES[clock.peakWeekday] },
    channels: byChannel(stamped),
  };
}
