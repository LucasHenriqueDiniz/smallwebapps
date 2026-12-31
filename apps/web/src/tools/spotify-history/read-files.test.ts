import { describe, expect, test } from "vitest";
import { ZipError } from "@/lib/zip-file";
import { historyCsv } from "./csv-out";
import { account, extended, json, zip } from "./fixtures";
import { KINDS, PRIVATE } from "./history";
import { NoHistory, readFiles } from "./read-files";

const open = (...files: File[]) => readFiles(files, () => {});
const titles = async (...files: File[]) => {
  const { history } = await open(...files);
  return Array.from(history.item, (item) => (item < 0 ? null : history.items[item].title));
};

const LAKE = extended("2024-03-02T18:05:41Z", "Lake Road", "The Paper Kites Club", 201_000);
const MOSS = extended("2024-03-03T09:00:10Z", "Moss", "Ada Fern", 45_000);

describe("the two exports", () => {
  test("opens the long one, zipped inside folders with any name, and skips the other files", async () => {
    const file = zip("my_spotify_data.zip", {
      "Spotify Extended Streaming History/Streaming_History_Audio_2024_0.json": [LAKE, MOSS],
      "Spotify Extended Streaming History/ReadMeFirst.pdf": "not json",
      "Dados da conta/Playlist1.json": { playlists: [] },
      "Dados da conta/Follow.json": [{ name: "x" }],
    });
    expect(await titles(file)).toEqual(["Lake Road", "Moss"]);
  });

  test("goes by the shape of the records when the name says nothing", async () => {
    expect(await titles(json("download.json", [LAKE]))).toEqual(["Lake Road"]);
    expect(await titles(json("copy (2).json", [account("2024-03-02 18:05", "Lake Road", "The Paper Kites Club", 201_000)]))).toEqual(["Lake Road"]);
  });

  test("reads the old names, and the podcasts of both", async () => {
    const episode = extended("2024-01-01T10:00:00Z", null, null, 900_000, { episode_name: "Ep 1", episode_show_name: "Night Radio" });
    const { history } = await open(json("endsong_0.json", [episode]), json("StreamingHistory_podcast_0.json", [{ endTime: "2024-02-01 10:00", podcastName: "Night Radio", episodeName: "Ep 2", msPlayed: 60_000 }]));
    expect(Array.from(history.kind, (kind) => KINDS[kind])).toEqual(["episode", "episode"]);
    expect(history.names).toEqual(["Night Radio"]);
  });

  test("counts videos apart, and keeps plays with no name", async () => {
    const { history } = await open(json("Streaming_History_Video_2024.json", [LAKE]), json("Streaming_History_Audio_2024.json", [extended("2024-05-05T10:00:00Z", null, null, 5_000)]));
    expect(Array.from(history.kind, (kind) => KINDS[kind])).toEqual(["video", "unnamed"]);
    expect(history.item[1]).toBe(-1);
  });

  test("takes the short export's Unknown Track for no name", async () => {
    expect(await titles(json("StreamingHistory0.json", [account("2024-03-02 18:05", "Unknown Track", "Unknown Artist", 40_000)]))).toEqual([null]);
  });

  test("marks private sessions and never keeps where or who", async () => {
    const { history } = await open(json("a.json", [extended("2024-03-02T18:05:41Z", "Secret", "Ada Fern", 90_000, { incognito_mode: true })]));
    expect(history.flags[0] & PRIVATE).toBe(PRIVATE);
    const everything = JSON.stringify(history) + (await (await historyCsv(history)).text());
    for (const secret of ["203.0.113.7", "someone-private", "ZZ", "agent", "android"]) expect(everything).not.toContain(secret);
  });
});

describe("the same play twice", () => {
  const older = json("Streaming_History_Audio_2024_0.json", [LAKE]);

  test("counts once in two downloads that overlap", async () => {
    expect(await titles(older, json("Streaming_History_Audio_2024_0.json", [LAKE, MOSS]))).toEqual(["Lake Road", "Moss"]);
  });

  test("stays twice when one file holds it twice", async () => {
    expect(await titles(json("a.json", [LAKE, LAKE]), json("b.json", [LAKE]))).toEqual(["Lake Road", "Lake Road"]);
  });

  test("counts once across the two exports, whose times differ by the seconds", async () => {
    const short = [
      account("2024-03-02 18:05", "Lake Road", "The Paper Kites Club", 201_000),
      account("2024-03-03 09:01", "Moss", "Ada Fern", 45_000),
      account("2024-04-01 08:00", "Only Short", "Ada Fern", 50_000),
    ];
    expect(await titles(older, json("x.json", [MOSS]), json("StreamingHistory_music_0.json", short))).toEqual(["Lake Road", "Moss", "Only Short"]);
  });

  test("counts once when the short export names another artist, as on a compilation", async () => {
    const short = [account("2024-03-02 18:05", "Lake Road", "A Guest Singer", 201_000)];
    expect(await titles(older, json("StreamingHistory0.json", short))).toEqual(["Lake Road"]);
  });

  test("keeps both when the artist and the length differ, or the time is further off", async () => {
    const short = [account("2024-03-02 18:05", "Lake Road", "A Guest Singer", 200_000), account("2024-03-02 18:09", "Lake Road", "A Guest Singer", 201_000)];
    expect(await titles(older, json("StreamingHistory0.json", short))).toHaveLength(3);
  });

  test("lets one long play answer for one short play only", async () => {
    const short = [account("2024-03-02 18:05", "Lake Road", "The Paper Kites Club", 201_000), account("2024-03-02 18:05", "Lake Road", "A Guest Singer", 201_000)];
    expect(await titles(older, json("StreamingHistory0.json", short))).toHaveLength(2);
  });

  test("matches one for one, so a song played twice within a minute keeps both", async () => {
    const short = [account("2024-03-02 18:05", "Lake Road", "The Paper Kites Club", 31_000), account("2024-03-02 18:06", "Lake Road", "The Paper Kites Club", 201_000)];
    expect(await titles(older, json("StreamingHistory0.json", short))).toHaveLength(2);
  });
});

describe("files that will not do", () => {
  test("says there is no history", async () => {
    await expect(open(zip("a.zip", { "Playlist1.json": { playlists: [] } }))).rejects.toThrow(NoHistory);
    await expect(open(json("empty.json", []))).rejects.toThrow("no listening history");
  });

  test("says a cut file is cut, and reads the good ones around it with a note", async () => {
    const cut = new File(['[{"ts":"2024-01-01T0'], "Streaming_History_Audio_2023_1.json");
    await expect(open(cut)).rejects.toThrow("Streaming_History_Audio_2023_1.json is cut short");
    const { note, history } = await open(cut, json("good.json", [LAKE]));
    expect(history.count).toBe(1);
    expect(note).toContain("Streaming_History_Audio_2023_1.json");
  });

  test("names a cut history whatever it is called, by how it begins", async () => {
    const cutLong = '[{"ts":"2024-01-01T00:00:00Z","platform":"ios","ms_played":1000},{"ts":"2024';
    const cutShort = '[{"endTime":"2024-01-01 10:00","artistName":"A","trackName":"B","msPlayed":1000},{"end';
    const file = zip("a.zip", { "Spotify Extended Streaming History/part1.json": cutLong, "x/copy.json": cutShort, "x/Playlist1.json": '{"playlists":[', "x/StreamingHistory0.json": [account("2024-03-02 18:05", "A", "B", 60_000)] });
    const { note } = await open(file);
    expect(note).toContain("part1.json, copy.json");
    expect(note).not.toContain("Playlist1");
  });

  test("says an empty file is empty, and never reports a share that is no number", async () => {
    const shares: number[] = [];
    const nothing = new File([], "StreamingHistory0.json");
    await expect(readFiles([nothing], (share) => shares.push(share))).rejects.toThrow("StreamingHistory0.json is empty");
    expect(shares.every(Number.isFinite)).toBe(true);
    expect((await open(nothing, json("a.json", [LAKE]))).note).toContain("StreamingHistory0.json is empty");
  });

  test("says no to a zip that was cut", async () => {
    const whole = zip("a.zip", { "StreamingHistory0.json": [account("2024-03-02 18:05", "A", "B", 1)] });
    await expect(open(new File([whole.slice(0, -40)], "a.zip"))).rejects.toThrow(ZipError);
  });

  test("says nothing about a read-me dropped with the files", async () => {
    const { note } = await open(json("a.json", [LAKE]), new File(["%PDF-1.7"], "ReadMeFirst.pdf"));
    expect(note).toBe("");
  });

  test("leaves out a line with no time or length", async () => {
    expect(await titles(json("a.json", [LAKE, { ...MOSS, ts: null }, { ...MOSS, ms_played: "long" }]))).toEqual(["Lake Road"]);
  });

  test("tells how far it is, ending short of the whole", async () => {
    const shares: number[] = [];
    await readFiles([json("a.json", [LAKE]), json("b.json", [MOSS])], (share) => shares.push(share));
    expect(shares).toEqual([...shares].sort());
    expect(shares.at(-1)).toBeCloseTo(0.9);
  });
});
