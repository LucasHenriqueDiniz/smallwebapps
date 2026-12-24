import { describe, expect, it } from "vitest";
import { busiestDay, countByDay, dayOf, historyGrid, longestSilence, longestStreak, shadeOf, shadeSteps, yearGrid } from "@/tools/tubetrace/calendar";
import { byChannel, comebacks, openedOnce, topVideosOf, wentQuiet } from "@/tools/tubetrace/channels";
import { readClock } from "@/tools/tubetrace/clock";
import { videoId } from "@/tools/tubetrace/covers";
import { UNKNOWN_CHANNEL, type WatchEntry } from "@/tools/tubetrace/history";
import { readPhases } from "@/tools/tubetrace/phases";
import { stampEntries } from "@/tools/tubetrace/recap";
import { SAMPLE_TIME_ZONE, sampleHistory } from "@/tools/tubetrace/sample";
import { PASSING, REGULARS } from "@/tools/tubetrace/sample-videos";
import { longestChannelRun, marathons } from "@/tools/tubetrace/sittings";
import { differentVideos, isMusic, milestones, mostRewatched, onThisDay } from "@/tools/tubetrace/videos";
import { readYears } from "@/tools/tubetrace/years";

const view = (time: string, channel = "A", id = "v1", title = id): WatchEntry => ({
  title,
  channel,
  url: `https://www.youtube.com/watch?v=${id}`,
  time: new Date(time),
});
const stamp = (entries: WatchEntry[], zone = "UTC") => stampEntries(entries, zone);
/** `count` views of one channel at noon, a day apart, from a date on. */
const daily = (from: string, count: number, channel: string) =>
  Array.from({ length: count }, (_, i) => view(new Date(Date.parse(`${from}T12:00:00Z`) + i * 86_400_000).toISOString(), channel, `${channel}${from}${i}`));

describe("stampEntries across a clock change", () => {
  it("keeps the local hour on both sides of New York's March change", () => {
    const [before, after] = stamp([view("2025-03-09T06:30:00Z"), view("2025-03-09T07:30:00Z")], "America/New_York");
    expect(before.local).toMatchObject({ hour: 1, minute: 30, day: dayOf(2025, 2, 9) });
    expect(after.local).toMatchObject({ hour: 3, minute: 30, day: dayOf(2025, 2, 9) });
  });

  it("places a view before 1970 UTC midnight and a half-hour zone on the right day", () => {
    const [item] = stamp([view("2025-06-01T19:00:00Z")], "Asia/Kolkata");
    expect(item.local).toMatchObject({ day: dayOf(2025, 5, 2), hour: 0, minute: 30, weekday: 1 });
  });
});

describe("calendar", () => {
  const counts = countByDay(stamp([...daily("2025-01-01", 3, "A"), ...daily("2025-01-10", 2, "A"), view("2025-01-10T13:00:00Z")]));

  it("finds the longest streak, the longest silence and the busiest day", () => {
    expect(longestStreak(counts)).toEqual({ from: dayOf(2025, 0, 1), to: dayOf(2025, 0, 3), days: 3 });
    expect(longestSilence(counts)).toEqual({ from: dayOf(2025, 0, 4), to: dayOf(2025, 0, 9), days: 6 });
    expect(busiestDay(counts)).toEqual({ day: dayOf(2025, 0, 10), count: 2 });
  });

  it("has no silence when every day has a view, and nothing at all when empty", () => {
    expect(longestSilence(countByDay(stamp(daily("2025-01-01", 4, "A"))))).toBeNull();
    expect(longestStreak(new Map())).toBeNull();
    expect(busiestDay(new Map())).toBeNull();
  });

  it("draws every day of a leap year once, starting on its own weekday", () => {
    const grid = yearGrid(new Map([[dayOf(2024, 1, 29), 7]]), 2024);
    expect(grid.cells).toHaveLength(366);
    expect(grid.cells[0]).toMatchObject({ column: 0, row: 1 });
    expect(grid.cells.filter(({ count }) => count === 7)).toHaveLength(1);
  });

  it("adds up to every view in the all-years grid", () => {
    const grid = historyGrid(counts, [2025]);
    expect(grid.cells.reduce((sum, { count }) => sum + count, 0)).toBe(6);
    expect(grid.cells.at(-1)).toMatchObject({ column: 52, to: dayOf(2025, 11, 31) });
  });

  it("shades by groups of similar size, so one huge day does not flatten the rest", () => {
    const steps = shadeSteps([1, 2, 3, 4, 5, 6, 7, 400]);
    expect(steps).toEqual([1, 3, 5, 7]);
    expect([0, 1, 4, 6, 400].map((count) => shadeOf(count, steps))).toEqual([0, 1, 2, 3, 4]);
    expect(shadeSteps([1, 1, 1])).toEqual([1]);
  });
});

describe("readClock", () => {
  it("counts the night from midnight to 4:59 and the weekend as Saturday and Sunday", () => {
    // 2025-06-07 is a Saturday.
    const clock = readClock(stamp([view("2025-06-07T00:10:00Z"), view("2025-06-07T04:59:00Z"), view("2025-06-09T05:00:00Z")]));
    expect(clock).toMatchObject({ night: 2, weekend: 2, peakWeekday: 6 });
    expect(clock.grid[6][4]).toBe(1);
  });
});

describe("channels", () => {
  const entries = [...daily("2023-01-01", 6, "Back"), ...daily("2024-01-01", 7, "Back"), ...daily("2023-02-01", 25, "Gone"), view("2025-06-01T12:00:00Z", "Once", "x"), view("2025-06-02T12:00:00Z", UNKNOWN_CHANNEL, "y")]
    .sort((a, b) => a.time.getTime() - b.time.getTime());
  const channels = byChannel(stamp(entries));

  it("ranks channels and leaves out views without one", () => {
    expect(channels.map(({ channel, views }) => [channel, views.length])).toEqual([["Gone", 25], ["Back", 13], ["Once", 1]]);
    expect(openedOnce(channels)).toBe(1);
  });

  it("calls it a comeback after six months, with five views on each side", () => {
    expect(comebacks(channels, 5)).toEqual([
      { channel: "Back", before: 6, after: 7, leftOn: dayOf(2023, 0, 6), backOn: dayOf(2024, 0, 1), gapDays: 360 },
    ]);
    const thin = byChannel(stamp([...daily("2023-01-01", 4, "B"), ...daily("2024-01-01", 9, "B")]));
    expect(comebacks(thin, 5)).toEqual([]);
  });

  it("lists as quiet only channels with 20 views and none in the last year of the file", () => {
    expect(wentQuiet(channels, dayOf(2025, 5, 2), 5).map(({ channel }) => channel)).toEqual(["Gone"]);
    expect(wentQuiet(channels, dayOf(2023, 6, 1), 5)).toEqual([]);
  });

  it("names a channel's videos by their latest title", () => {
    const [channel] = byChannel(stamp([view("2025-01-01T10:00:00Z", "A", "v1", "Old"), view("2025-01-02T10:00:00Z", "A", "v1", "New")]));
    expect(topVideosOf(channel, 3)).toEqual([{ url: "https://www.youtube.com/watch?v=v1", label: "New", count: 2 }]);
  });
});

describe("readPhases", () => {
  it("joins months led by one channel across a single skipped month, and drops a one-month lead", () => {
    const entries = [...daily("2025-01-01", 31, "Bread"), ...daily("2025-03-01", 31, "Bread"), ...daily("2025-05-01", 6, "Chess")];
    const { rows, months } = readPhases(stamp(entries), 8);
    expect(months).toBe(5);
    expect(rows).toHaveLength(1);
    expect(rows[0].phases).toEqual([{ channel: "Bread", from: 2025 * 12, to: 2025 * 12 + 2, views: 62, outOf: 62 }]);
  });

  it("reads nothing out of an empty history", () => {
    expect(readPhases([], 8).rows).toEqual([]);
  });
});

describe("sittings", () => {
  const night = [0, 20, 49, 79].map((minutes) => view(new Date(Date.UTC(2025, 0, 1, 22, minutes)).toISOString(), minutes === 20 ? "B" : "A", `s${minutes}`));

  it("splits where 30 minutes or more pass between two videos", () => {
    const [first, ...rest] = marathons(stamp(night), 3);
    expect(first).toMatchObject({ minutes: 49, topChannel: { label: "A", count: 2 } });
    expect(first.views).toHaveLength(3);
    expect(rest).toEqual([]);
  });

  it("finds the longest run of one channel, and never a run of unknown ones", () => {
    expect(longestChannelRun(stamp(night))).toMatchObject({ channel: "A", views: { length: 2 } });
    const unknown = [1, 2, 3].map((minute) => view(`2025-01-01T10:0${minute}:00Z`, UNKNOWN_CHANNEL, `u${minute}`));
    expect(longestChannelRun(stamp(unknown))).toBeNull();
  });
});

describe("videos", () => {
  const music = { ...view("2025-02-03T10:00:00Z", "A", "v1", "Song (new)"), url: "https://music.youtube.com/watch?v=v1" };
  const removed: WatchEntry = { title: "a video that has been removed", channel: UNKNOWN_CHANNEL, time: new Date("2025-03-01T10:00:00Z") };
  const stamped = stamp([view("2024-02-03T10:00:00Z", "A", "v1", "Song"), music, view("2025-02-04T10:00:00Z", "B", "v2"), removed]);

  it("treats one video on YouTube and on YouTube Music as the same video", () => {
    expect(differentVideos(stamped)).toBe(2);
    expect(mostRewatched(stamped, 5)).toMatchObject([{ title: "Song (new)", count: 2 }]);
    expect(stamped.filter(isMusic)).toHaveLength(1);
  });

  it("names the first view and the round numbers the history reached", () => {
    expect(milestones(stamped).map(({ number }) => number)).toEqual([1]);
    expect(milestones(stamp(daily("2025-01-01", 120, "A"))).map(({ number }) => number)).toEqual([1, 100]);
  });

  it("gathers the same calendar day across years, newest first", () => {
    expect(onThisDay(stamped, 1, 3).map(({ year, views }) => [year, views.length])).toEqual([[2025, 1], [2024, 1]]);
  });
});

describe("readYears", () => {
  it("counts a channel as new only in the first year it appears", () => {
    const rows = readYears(stamp([...daily("2024-01-01", 3, "A"), ...daily("2025-01-01", 2, "A"), ...daily("2025-02-01", 1, "B")]));
    expect(rows).toMatchObject([
      { year: 2025, views: 3, channels: 2, newChannels: 1, topChannel: "A", daysWithViews: 3 },
      { year: 2024, views: 3, channels: 1, newChannels: 1 },
    ]);
  });
});

describe("the example history", () => {
  const stamped = stamp(sampleHistory(), SAMPLE_TIME_ZONE);

  it("is the same every time and shows each thing the page can show", () => {
    expect(sampleHistory()).toEqual(sampleHistory());
    expect(stamped.length).toBeGreaterThan(5_000);
    const channels = byChannel(stamped);
    expect(readPhases(stamped, 8).rows.length).toBeGreaterThan(5);
    expect(comebacks(channels, 5).length).toBeGreaterThan(1);
    expect(wentQuiet(channels, stamped[stamped.length - 1].local.day, 5).length).toBeGreaterThan(1);
    expect(mostRewatched(stamped, 1)[0].title).toMatch(/^Baby Shark Dance/);
  });

  it("never opens a video before the day it came out", () => {
    const published = new Map([...Object.values(REGULARS).flatMap(({ videos }) => videos), ...PASSING.map(([, ...video]) => video)].map(([id, day]) => [id, Date.parse(day)]));
    const tooEarly = sampleHistory().filter(({ url, time }) => !(published.get(videoId(url) ?? "")! < time.getTime()));
    expect(tooEarly).toEqual([]);
  });

  it("is in time order", () => {
    expect(stamped.every((item, i) => i === 0 || item.entry.time >= stamped[i - 1].entry.time)).toBe(true);
  });
});
