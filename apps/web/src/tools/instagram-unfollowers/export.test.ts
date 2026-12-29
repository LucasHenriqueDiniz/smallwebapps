import { strToU8, zipSync } from "fflate";
import { describe, expect, it, test } from "vitest";
import { arranged, compare, looksCut } from "./compare";
import { OPENS } from "@/lib/file-kind";
import { missing, readExport, readHtml, readJson } from "./export";

const FOLDER = "connections/followers_and_following";
const followers = (names: string[], timestamp = 1_600_000_000) => JSON.stringify(names.map((value) => ({ title: "", media_list_data: [], string_list_data: [{ href: `https://www.instagram.com/${value}`, value, timestamp }] })));
/** The way it has come since 2025: the name moved to the title and the link got a piece more. */
const following = (names: string[]) => JSON.stringify({ relationships_following: names.map((title) => ({ title, string_list_data: [{ href: `https://www.instagram.com/_u/${title}`, timestamp: 1_700_000_000 }] })) });
const zip = (files: Record<string, string>) => new File([zipSync(Object.fromEntries(Object.entries(files).map(([path, text]) => [path, strToU8(text)]))) as BlobPart], "instagram-me.zip");
const names = (accounts: { name: string }[] | undefined) => accounts?.map(({ name }) => name);

describe("readExport", () => {
  it.each(OPENS["instagram-unfollowers"].filter((ending) => ending !== "zip"))("opens a loose .%s, like the home page says", async (ending) => {
    const content = ending === "json" ? followers(["ana"]) : '<a href="https://www.instagram.com/ana">ana</a>';
    expect((await readExport([new File([content], `followers_1.${ending}`)])).followers).toHaveLength(1);
  });

  test("joins the numbered parts and reads both shapes of the list", async () => {
    const found = await readExport([zip({
      [`${FOLDER}/followers_1.json`]: followers(["ana", "rui"]),
      [`${FOLDER}/followers_2.json`]: followers(["Marta", "ana"]),
      [`${FOLDER}/following.json`]: following(["rui", "chef"]),
      [`${FOLDER}/following_hashtags.json`]: following(["notaperson"]),
      "media/posts.json": "[]",
    })]);
    expect(names(found.followers)).toEqual(["ana", "rui", "marta"]);
    expect(names(found.following)).toEqual(["rui", "chef"]);
    expect(found.following![0].since).toBe(1_700_000_000_000);
  });

  test("takes the two files from inside the zip", async () => {
    const found = await readExport([new File([followers(["ana"])], "followers_1.json"), new File([following(["ana"])], "following.json")]);
    expect(missing(found)).toBe("");
  });

  test("says which list is missing", async () => {
    expect(missing(await readExport([zip({ "messages/inbox.json": "[]" })]))).toContain("no follower list");
    expect(missing(await readExport([new File([followers(["ana"])], "followers_1.json")]))).toContain("Now drop the file called following");
  });
});

test("readJson falls back on the link when no field has the name", () => {
  expect(readJson(`[{"string_list_data":[{"href":"https://www.instagram.com/_u/only.link"}]}]`)).toEqual([{ name: "only.link", since: null }]);
});

test("readHtml takes the names and the dates", () => {
  const entry = (name: string, date: string) => `<div><h2>${name}</h2><div><div><a target="_blank" href="https://www.instagram.com/_u/${name}">https://www.instagram.com/_u/${name}</a></div><div>${date}</div></div></div>`;
  const [first, second] = readHtml(entry("ana.b", "Jan 02, 2024 3:04 pm") + entry("rui", "sometime"));
  expect(first).toEqual({ name: "ana.b", since: Date.parse("Jan 02, 2024 3:04 pm") });
  expect(second).toEqual({ name: "rui", since: null });
});

describe("compare", () => {
  const at = (list: string[], since: number | null = 0) => list.map((name) => ({ name, since }));
  const now = { followers: at(["ana", "rui", "new"]), following: at(["ana", "chef"]) };

  test("tells who does not follow back, from both sides", () => {
    const views = compare(now, null);
    expect(names(views["one-way"])).toEqual(["chef"]);
    expect(names(views.fans)).toEqual(["rui", "new"]);
    expect(names(views.mutual)).toEqual(["ana"]);
    expect(views.pending).toBeUndefined();
    expect(views.left).toBeUndefined();
  });

  test("tells who left since an older export", () => {
    const views = compare(now, { followers: at(["ana", "rui", "gone"]) });
    expect(names(views.left)).toEqual(["gone"]);
    expect(names(views.joined)).toEqual(["new"]);
  });

  test("notices an export of the last year only", () => {
    // Made in 2024 and opened today: what counts is the distance between the follows.
    const made = Date.UTC(2024, 11, 24);
    expect(looksCut({ followers: at(["ana"], made - 1e10), following: at(["rui"], made) })).toBe(true);
    expect(looksCut({ followers: at(["ana"], made), following: at(["rui"], made - 1e11) })).toBe(false);
    expect(looksCut({ followers: at(["ana"], null) })).toBe(false);
  });

  test("searches with or without the @, and puts accounts without a date last", () => {
    const list = [{ name: "b.ana", since: null }, { name: "ana", since: 5 }, { name: "ana2", since: 9 }, { name: "rui", since: 1 }];
    expect(names(arranged(list, "@Ana", "new"))).toEqual(["ana2", "ana", "b.ana"]);
    expect(names(arranged(list, "", "name"))).toEqual(["ana", "ana2", "b.ana", "rui"]);
  });
});
