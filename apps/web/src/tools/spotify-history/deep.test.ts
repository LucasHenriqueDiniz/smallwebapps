import { describe, expect, test } from "vitest";
import { firstHeard, leftBehind, mostInADay, mostSkipped } from "./deep";
import { extended } from "./fixtures";
import { buildHistory } from "./history";
import { readPlay } from "./record";
import { scopeOf } from "./scope";

const play = (ts: string, track: string, artist: string, more = {}, ms = 60_000) => readPlay(extended(ts, track, artist, ms, more), "extended", false)!;
const skip = (minute: number, more = { reason_end: "fwdbtn" }, ms = 4_000) => play(`2024-06-02T10:${String(minute).padStart(2, "0")}:00Z`, "Nope", "Bo", more, ms);

const old = Array.from({ length: 30 }, (_, i) => play(`2022-01-01T10:${String(i).padStart(2, "0")}:00Z`, "Old", "Gone Band"));
const history = buildHistory([
  ...old,
  play("2023-06-01T10:00:00Z", "Loop", "Bo"),
  play("2024-06-01T10:00:00Z", "Loop", "Bo"),
  play("2024-06-01T11:00:00Z", "Loop", "Bo"),
  play("2024-06-01T12:00:00Z", "Loop", "Bo"),
  skip(1), skip(2), skip(3), skip(4),
  skip(5, { skipped: true } as never),
  skip(6, { reason_end: "fwdbtn" }, 100_000),
]);
const { plays } = scopeOf(history, null, false);
const title = (item: number) => history.items[item].title;

describe("what the long history tells", () => {
  test("the song played most in one day", () => {
    const year = mostInADay(history, scopeOf(history, 2024, false).plays)!;
    expect([title(year.item), year.times]).toEqual(["Loop", 3]);
    expect(title(mostInADay(history, plays)!.item)).toBe("Old");
  });

  test("the artists left behind, as of the year picked", () => {
    expect(leftBehind(history, null, false).map((left) => history.names[left.artist])).toEqual(["Gone Band"]);
    expect(leftBehind(history, 2022, false)).toEqual([]);
    expect(leftBehind(history, 2023, false)).toHaveLength(1);
  });

  test("a second of an artist is enough not to have left them", () => {
    const back = buildHistory([...old, play("2023-06-01T10:00:00Z", "Old", "Gone Band", {}, 1_000)]);
    expect(leftBehind(back, null, false)).toEqual([]);
  });

  test("an artist only heard in private sessions is not named until those count", () => {
    const secret = old.map((one) => ({ ...one, isPrivate: true }));
    const hidden = buildHistory([...secret, play("2024-06-01T10:00:00Z", "Loop", "Bo")]);
    expect(leftBehind(hidden, null, false)).toEqual([]);
    expect(leftBehind(hidden, null, true)).toHaveLength(1);
  });

  test("a private play is enough not to have left them", () => {
    const back = buildHistory([...old, play("2023-06-01T10:00:00Z", "Old", "Gone Band", { incognito_mode: true })]);
    expect(leftBehind(back, null, false)).toEqual([]);
  });

  test("a private play is no date either: last heard is the last one that shows", () => {
    const later = play("2022-06-01T10:00:00Z", "Old", "Gone Band", { incognito_mode: true });
    const gone = buildHistory([...old, later, play("2024-06-01T10:00:00Z", "Loop", "Bo")]);
    expect(leftBehind(gone, null, false)[0].lastDay).toBe(gone.day[0]);
    expect(leftBehind(gone, null, true)[0].lastDay).toBe(gone.day[30]);
  });

  test("nor does it move the day the twelve months are counted from", () => {
    const later = play("2024-06-01T10:00:00Z", "Loop", "Bo", { incognito_mode: true });
    const gone = buildHistory([...old, later]);
    expect(leftBehind(gone, null, false)).toEqual([]);
    expect(leftBehind(gone, null, true)).toHaveLength(1);
  });

  test("skips before 30 seconds, five or more, and a late press of next is not one", () => {
    const skipped = mostSkipped(history, plays)!;
    expect([title(skipped.item), skipped.times]).toEqual(["Nope", 5]);
    expect(mostSkipped(buildHistory([skip(1), skip(2)]), Int32Array.of(0, 1))).toBeNull();
  });

  test("the first day a song was heard", () => {
    const loop = history.items.findIndex((item) => item.title === "Loop");
    expect(firstHeard(history, plays, [loop]).get(loop)).toBe(history.day[30]);
  });
});
