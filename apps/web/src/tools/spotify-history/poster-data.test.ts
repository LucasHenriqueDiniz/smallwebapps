import { expect, test } from "vitest";
import { extended } from "./fixtures";
import { buildHistory } from "./history";
import { posterData } from "./poster-data";
import { readPlay } from "./record";
import { scopeOf } from "./scope";

const play = (year: number, more = {}, isVideo = false) => readPlay(extended(`${year}-06-01T10:00:00Z`, "Song", "Artist", 60_000, more), "extended", isVideo)!;
const history = buildHistory([play(2020, { incognito_mode: true }), play(2021), play(2024), play(2025, {}, true)]);
const title = (year: number | null, withPrivate = false) => posterData(history, scopeOf(history, year, withPrivate))?.title;

test("the picture names only the years it counts", () => {
  expect(title(null)).toBe("2021 to 2024");
  expect(title(null, true)).toBe("2020 to 2024");
  expect(title(2021)).toBe("2021");
  expect(title(2025)).toBeUndefined();
});
