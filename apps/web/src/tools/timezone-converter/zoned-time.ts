const DAY_MS = 24 * 60 * 60 * 1000;

/** What clocks in the zone read at that instant, as if it were a UTC time. */
function wallClock(instant: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric", month: "numeric", day: "numeric",
    hour: "numeric", minute: "numeric", second: "numeric",
  }).formatToParts(instant);
  const read = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
  // Not Date.UTC, which takes the year 2 of a half-typed "2026" for 1902.
  const clock = new Date(0);
  clock.setUTCFullYear(read("year"), read("month") - 1, read("day"));
  return clock.setUTCHours(read("hour"), read("minute"), read("second"));
}

/** Milliseconds the zone is ahead of UTC at that instant; negative west of Greenwich. */
function zoneOffset(instant: number, timeZone: string): number {
  return wallClock(instant, timeZone) - instant;
}

/** What clocks in the zone read at that instant, in the shape a datetime-local field takes. */
export function wallTimeAt(instant: Date, timeZone: string): string {
  return new Date(wallClock(instant.getTime(), timeZone)).toISOString().slice(0, "2026-07-01T12:00".length);
}

/**
 * The instant at which clocks in `timeZone` read `wallTime` ("2026-07-01T12:00").
 *
 * Only the offsets in force a day before and a day after can apply, which is
 * what settles the two hours a clock change makes special: a time that happens
 * twice resolves to its first pass, and a time that is skipped moves forward by
 * the length of the gap.
 */
export function instantInZone(wallTime: string, timeZone: string): Date {
  const asUtc = Date.parse(`${wallTime}Z`);
  const offsetBefore = zoneOffset(asUtc - DAY_MS, timeZone);
  const offsetAfter = zoneOffset(asUtc + DAY_MS, timeZone);
  const match = [offsetBefore, offsetAfter].find((offset) => zoneOffset(asUtc - offset, timeZone) === offset);
  return new Date(asUtc - (match ?? offsetBefore));
}

/** `wallTime` in `fromZone`, as clocks in `toZone` show it: "Tue, Jun 30, 11:00 PM". */
export function convertWallTime(wallTime: string, fromZone: string, toZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: toZone,
      weekday: "short",
      month: "short", day: "numeric",
      hour: "2-digit", minute: "2-digit",
      hour12: true,
    }).format(instantInZone(wallTime, fromZone));
  } catch {
    return "—";
  }
}
