import { afterAll, describe, expect, test } from "vitest";
import { buildHistory } from "./history";
import { rankOf } from "./rank";
import { readPlay } from "./record";
import { partOfYear, scopeOf, totalsOf, yearsOf } from "./scope";
import { account, extended } from "./fixtures";
import { monthsOf, weekOf } from "./time";

const zone = process.env.TZ;
afterAll(() => {
  process.env.TZ = zone;
});

const at = (ts: string, ms = 60_000) => readPlay(extended(ts, "Song", "Artist", ms), "extended", false)!;

function historyIn(timeZone: string, ...times: string[]) {
  process.env.TZ = timeZone;
  return buildHistory(times.map((ts) => at(ts)));
}

describe("the reader's own calendar", () => {
  test("puts New Year's Eve in the year the reader saw", () => {
    const berlin = historyIn("Europe/Berlin", "2023-12-31T23:30:00Z");
    expect([berlin.year[0], berlin.month[0], berlin.hour[0]]).toEqual([2024, 0, 0]);
    const newYork = historyIn("America/New_York", "2023-12-31T23:30:00Z");
    expect([newYork.year[0], newYork.month[0], newYork.hour[0]]).toEqual([2023, 11, 18]);
  });

  test("follows daylight saving", () => {
    const london = historyIn("Europe/London", "2024-03-31T00:30:00Z", "2024-03-31T01:30:00Z", "2024-10-27T00:30:00Z", "2024-10-27T01:30:00Z");
    expect(Array.from(london.hour)).toEqual([0, 2, 1, 1]);
    expect(london.day[0]).toBe(london.day[1]);
  });

  test("starts the week on Monday and lights the right hour", () => {
    const history = historyIn("UTC", "2024-01-01T08:00:00Z", "2024-01-07T23:00:00Z");
    const week = weekOf(history, scopeOf(history, null, false).plays);
    expect([week[0][8], week[6][23]]).toEqual([60_000, 60_000]);
  });

  test("lists every month of a year, and from first to last for all of it", () => {
    const history = historyIn("UTC", "2023-11-15T12:00:00Z", "2024-02-15T12:00:00Z");
    const all = scopeOf(history, null, false).plays;
    expect(monthsOf(history, all, null).map(({ month, ms }) => [month, ms])).toEqual([[10, 60_000], [11, 0], [0, 0], [1, 60_000]]);
    expect(monthsOf(history, scopeOf(history, 2024, false).plays, 2024)).toHaveLength(12);
    expect(partOfYear(history, scopeOf(history, 2023, false).plays)).toEqual([10, 10]);
  });

  test("says nothing about a year with both ends", () => {
    const whole = historyIn("UTC", "2024-01-02T00:00:00Z", "2024-12-30T00:00:00Z");
    expect(partOfYear(whole, scopeOf(whole, 2024, false).plays)).toBeNull();
  });
});

describe("what counts", () => {
  test("a play from 30 seconds, and every second as time", () => {
    process.env.TZ = "UTC";
    const history = buildHistory([at("2024-01-01T00:00:00Z", 29_999), at("2024-01-02T00:00:00Z", 30_000)]);
    const totals = totalsOf(history, scopeOf(history, null, false).plays);
    expect(totals).toEqual({ ms: 59_999, plays: 1, songs: 1, artists: 1, days: 1, first: 1 });
  });

  test("private sessions only when asked, and videos never", () => {
    const secret = readPlay(extended("2024-01-01T00:00:00Z", "A", "B", 60_000, { incognito_mode: true }), "extended", false)!;
    const video = readPlay(extended("2024-01-02T00:00:00Z", "A", "B", 60_000), "extended", true)!;
    const history = buildHistory([secret, video]);
    expect(Array.from(scopeOf(history, null, false).plays)).toEqual([]);
    expect(Array.from(scopeOf(history, null, true).plays)).toEqual([0]);
    expect(Array.from(scopeOf(history, null, true).videos)).toEqual([1]);
  });
});

describe("a private session that is not counted", () => {
  const secret = (ts: string) => readPlay(extended(ts, "A", "B", 60_000, { incognito_mode: true }), "extended", false)!;

  test("adds no year to pick and no month to the note", () => {
    process.env.TZ = "UTC";
    const history = buildHistory([secret("2022-05-01T00:00:00Z"), secret("2023-01-01T00:00:00Z"), at("2023-03-01T00:00:00Z"), secret("2023-12-01T00:00:00Z")]);
    expect(yearsOf(history, scopeOf(history, null, false))).toEqual([2023]);
    expect(yearsOf(history, scopeOf(history, null, true))).toEqual([2022, 2023]);
    expect(partOfYear(history, scopeOf(history, 2023, false).plays)).toEqual([2, 2]);
  });
});

describe("how many artists", () => {
  test("is the length of the list: not one with no name, nor one only heard in passing", () => {
    process.env.TZ = "UTC";
    const nameless = readPlay(account("2024-01-01 10:00", "Song", "Unknown Artist", 60_000), "account", false)!;
    const passing = readPlay(extended("2024-01-02T10:00:00Z", "Blink", "Cy", 2_000), "extended", false)!;
    const history = buildHistory([nameless, passing, at("2024-01-03T10:00:00Z")]);
    const { plays } = scopeOf(history, null, false);
    expect(totalsOf(history, plays).artists).toBe(1);
    expect(rankOf(history, plays, "artists", "time").map((row) => row.name)).toEqual(["Artist"]);
    expect(totalsOf(history, plays).songs).toBe(rankOf(history, plays, "songs", "time").length);
  });
});
