import { describe, expect, test } from "vitest";
import { rankingCsv } from "./csv-out";
import { extended } from "./fixtures";
import { buildHistory } from "./history";
import { found, listsIn, rankOf } from "./rank";
import { readPlay } from "./record";
import { scopeOf } from "./scope";

const play = (day: number, track: string, artist: string, ms: number, more = {}) =>
  readPlay(extended(`2024-01-${String(day).padStart(2, "0")}T10:00:00Z`, track, artist, ms, more), "extended", false)!;

const history = buildHistory([
  play(1, "Zebra", "Bo", 100_000),
  play(2, "Acorn", "Bo", 100_000),
  play(3, "Long One", "Émile", 500_000),
  play(4, "=1+1", "Bo", 40_000),
  play(5, "Blink", "Cy", 2_000),
  play(6, "Never", "Dee", 0),
]);
const { plays } = scopeOf(history, null, false);
const names = (list: Parameters<typeof rankOf>[2], measure: "time" | "plays") => rankOf(history, plays, list, measure).map((row) => row.name);

describe("rankings", () => {
  test("by time and by plays", () => {
    expect(names("artists", "time")).toEqual(["Émile", "Bo"]);
    expect(names("artists", "plays")).toEqual(["Bo", "Émile"]);
  });

  test("break a tie by the other measure and then by the alphabet", () => {
    expect(names("songs", "time")).toEqual(["Long One", "Acorn", "Zebra", "=1+1"]);
    expect(names("songs", "plays")).toEqual(["Long One", "Acorn", "Zebra", "=1+1"]);
  });

  test("add up songs by their album", () => {
    expect(rankOf(history, plays, "albums", "time")[1]).toMatchObject({ name: "Bo LP", by: "Bo", plays: 3, ms: 240_000 });
  });

  test("search without minding accents, keeping the place in the whole list", () => {
    const rows = rankOf(history, plays, "artists", "time");
    expect(found(rows, "emi").map(({ place }) => place)).toEqual([1]);
    expect(found(rows, "BO")).toEqual([{ row: rows[1], place: 2 }]);
    expect(found(rows, "  ")).toHaveLength(2);
  });

  test("offers only the lists that have something, so podcasts alone open on podcasts", () => {
    const radio = buildHistory([play(1, null as never, null as never, 900_000, { episode_name: "Ep", episode_show_name: "Night Radio" })]);
    expect(listsIn(radio, scopeOf(radio, null, false).plays)).toEqual(["shows"]);
    expect(listsIn(history, plays)).toEqual(["artists", "songs", "albums"]);
  });

  test("save every list, and a title that looks like a formula stays text", () => {
    const csv = rankingCsv(history, plays, "time");
    expect(csv.startsWith("﻿list,place,name,artist,plays,minutes\n")).toBe(true);
    expect(csv).toContain("artist,1,Émile,,1,8\n");
    expect(csv).toContain("song,4,'=1+1,Bo,1,1\n");
  });
});
