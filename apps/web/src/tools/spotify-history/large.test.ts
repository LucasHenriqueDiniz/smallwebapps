/** Twenty files of ten thousand plays each, with an answer that can be worked out by hand. */
import { expect, test } from "vitest";
import { historyCsv } from "./csv-out";
import { extended, json, zip } from "./fixtures";
import { rankOf } from "./rank";
import { readFiles } from "./read-files";
import { scopeOf, totalsOf } from "./scope";

const FILES = 20;
const EACH = 10_000;
const ARTISTS = 100;
const SONGS = 1_000;

const record = (n: number) => extended(new Date(Date.UTC(2015, 0, 1) + n * 1_500_000).toISOString().replace(".000Z", "Z"), `Song ${n % SONGS}`, `Artist ${n % ARTISTS}`, n % 4 === 0 ? 10_000 : 200_000);

test("reads 200,000 plays and counts them right", async () => {
  const files = Object.fromEntries(Array.from({ length: FILES }, (_, f) => [`Streaming_History_Audio_${f}.json`, Array.from({ length: EACH }, (_, i) => record(f * EACH + i))]));
  const { history } = await readFiles([zip("my_spotify_data.zip", files), json("Streaming_History_Audio_0.json", files["Streaming_History_Audio_0.json"])], () => {});
  const { plays } = scopeOf(history, null, false);
  const totals = totalsOf(history, plays);
  expect(history.count).toBe(FILES * EACH);
  expect([totals.plays, totals.songs, totals.artists]).toEqual([150_000, 750, 75]);
  expect(totals.ms).toBe(50_000 * 10_000 + 150_000 * 200_000);
  expect(rankOf(history, plays, "songs", "plays")[0]).toMatchObject({ name: "Song 1", plays: 200 });
  expect(rankOf(history, plays, "artists", "plays")[0]).toMatchObject({ name: "Artist 1", plays: 2_000 });
  expect((await (await historyCsv(history)).text()).trimEnd().split("\n")).toHaveLength(FILES * EACH + 1);
}, 60_000);
