const DAY_MS = 24 * 60 * 60 * 1000;

/** Milliseconds the zone is ahead of UTC at that instant; negative west of Greenwich. */
function zoneOffset(instant: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric", month: "numeric", day: "numeric",
    hour: "numeric", minute: "numeric", second: "numeric",
  }).formatToParts(instant);
  const read = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
  const wallClock = Date.UTC(read("year"), read("month") - 1, read("day"), read("hour"), read("minute"), read("second"));
  return wallClock - instant;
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
