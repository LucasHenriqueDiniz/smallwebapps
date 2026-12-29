/** The week against the clock: when in the day, and on which weekday, videos were opened. */
import { peak, type StampedEntry } from "./recap";

/** The night runs from midnight to 5 am. */
const NIGHT_END = 5;

export type Clock = {
  /** `grid[weekday][hour]`, Sunday first. */
  grid: number[][];
  hours: number[];
  weekdays: number[];
  peakHour: number;
  peakWeekday: number;
  /** The single busiest hour of the week. */
  peakSlot: { weekday: number; hour: number; count: number };
  night: number;
  weekend: number;
};

export function readClock(stamped: readonly StampedEntry[]): Clock {
  const grid = Array.from({ length: 7 }, () => new Array<number>(24).fill(0));
  const hours = new Array<number>(24).fill(0);
  const weekdays = new Array<number>(7).fill(0);
  for (const { local } of stamped) {
    grid[local.weekday][local.hour] += 1;
    hours[local.hour] += 1;
    weekdays[local.weekday] += 1;
  }
  const slot = peak(grid.flat());
  return {
    grid,
    hours,
    weekdays,
    peakHour: peak(hours),
    peakWeekday: peak(weekdays),
    peakSlot: { weekday: Math.floor(slot / 24), hour: slot % 24, count: grid.flat()[slot] },
    night: hours.slice(0, NIGHT_END).reduce((sum, count) => sum + count, 0),
    weekend: weekdays[0] + weekdays[6],
  };
}
