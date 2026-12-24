import { describe, expect, it } from "vitest";
import { byChannel } from "@/tools/tubetrace/channels";
import { videoId } from "@/tools/tubetrace/covers";
import type { WatchEntry } from "@/tools/tubetrace/history";
import { stampEntries, type StampedEntry } from "@/tools/tubetrace/recap";
import { facesByChannel } from "@/tools/tubetrace/report/art/pictures";
import { coverAddress } from "@/tools/tubetrace/covers";
import { postersFor } from "@/tools/tubetrace/report/rewind/posters";
import { fitSize, widthOf, wrap } from "@/tools/tubetrace/report/rewind/svg-text";
import { openingYear, rewindOf } from "@/tools/tubetrace/rewind";

const DAY_MS = 86_400_000;
const view = (time: string, channel = "A", id = "aaaaaaaaaaa"): WatchEntry => ({ title: id, channel, url: `https://www.youtube.com/watch?v=${id}`, time: new Date(time) });
const stamp = (entries: WatchEntry[]) => stampEntries(entries, "UTC");
/** A view a day from a date on, each of its own channel. */
const daily = (from: string, length: number) => Array.from({ length }, (_, i) => view(new Date(Date.parse(`${from}T12:00:00Z`) + i * DAY_MS).toISOString(), `C${from}${i}`));
const inYear = (stamped: StampedEntry[], year: number) => stamped.filter(({ local }) => local.year === year);

describe("rewindOf", () => {
  const all = stamp([view("2024-05-01T10:00:00Z", "Old"), view("2025-01-01T09:00:00Z", "Old"), view("2025-01-01T09:10:00Z", "New"), view("2025-02-28T09:00:00Z", "New")]);
  const whole = byChannel(all);

  it("names as new only the channels never opened in an earlier year", () => {
    expect(rewindOf(inYear(all, 2025), whole, 2025, 2024).crowd).toEqual({ names: ["New"], areNew: true });
  });

  it("does not call every channel new in the first year of the file", () => {
    expect(rewindOf(inYear(all, 2024), whole, 2024, 2024).crowd).toEqual({ names: ["Old"], areNew: false });
  });

  it("gives a year a column a month with a bar a day, and the whole file a column a year", () => {
    const { columns, daysWithVideo } = rewindOf(inYear(all, 2025), whole, 2025, 2024);
    expect(columns.map(({ bars }) => bars.length)).toEqual([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);
    expect([columns[0].bars[0], columns[1].bars[27], daysWithVideo]).toEqual([2, 1, 2]);
    expect(rewindOf(all, whole, null, 2024).columns.map(({ label }) => label)).toEqual(["2024", "2025"]);
  });

  it("counts the last day of a leap year inside its column", () => {
    const leap = stamp([view("2024-12-31T12:00:00Z")]);
    expect(rewindOf(leap, byChannel(leap), null, 2024).columns[0].bars[52]).toBe(1);
  });

  it("leaves out the posters a small file has nothing to say on", () => {
    const lonely = stamp([view("2025-01-01T09:00:00Z")]);
    expect(postersFor(rewindOf(lonely, byChannel(lonely), 2025, 2025)).map(({ id }) => id)).toEqual(["year", "channel", "top", "first", "hour", "crowd", "days"]);
  });
});

describe("openingYear", () => {
  it("skips a year that has just begun when the one before is fuller", () => {
    expect(openingYear(stamp([...daily("2025-03-01", 80), ...daily("2026-01-01", 3)]), [2026, 2025])).toBe(2025);
  });

  it("opens on the newest year otherwise, and on the only one there is", () => {
    expect(openingYear(stamp([...daily("2025-03-01", 80), ...daily("2026-01-01", 60)]), [2026, 2025])).toBe(2026);
    expect(openingYear(stamp(daily("2026-01-01", 3)), [2026])).toBe(2026);
  });
});

describe("covers", () => {
  it("reads the ID of a video and refuses anything else in its place", () => {
    expect(videoId("https://music.youtube.com/watch?v=dQw4w9WgXcQ&list=x")).toBe("dQw4w9WgXcQ");
    expect(videoId("https://www.youtube.com/watch?v=../../evil")).toBeNull();
    expect(videoId(undefined)).toBeNull();
  });

  it("stands the most opened video for the channel", () => {
    const stamped = stamp([view("2025-01-01T09:00:00Z", "A", "once0000000"), view("2025-01-02T09:00:00Z", "A", "twice000000"), view("2025-01-03T09:00:00Z", "A", "twice000000")]);
    const covers = ["twice000000", "once0000000"].map(coverAddress);
    expect(facesByChannel(byChannel(stamped))("A")).toEqual(covers);
    expect(facesByChannel(byChannel(stamped), () => "https://example.com/a.jpg")("A")).toEqual(["https://example.com/a.jpg", ...covers]);
  });
});

describe("text in a poster", () => {
  it("shrinks a long line and leaves a short one alone", () => {
    expect(fitSize("2026", "display", 100, 900)).toBe(100);
    const size = fitSize("A channel with quite a long name", "display", 100, 900);
    expect(widthOf("A channel with quite a long name", "display", size)).toBeCloseTo(900, 5);
  });

  it("wraps at spaces, and ends in an ellipsis when the lines run out", () => {
    expect(wrap("Losing on time, a study", "display", 60, 400, 2)).toEqual(["Losing on time,", "a study"]);
    const cut = wrap("one two three four five six seven eight nine ten", "body", 60, 300, 2);
    expect(cut).toHaveLength(2);
    expect(cut[1]).toMatch(/…$/);
  });

  it("cuts a single word that is wider than the poster", () => {
    const [line] = wrap("W".repeat(60), "display", 60, 500, 2);
    expect(widthOf(line, "display", 60)).toBeLessThanOrEqual(500);
  });
});
