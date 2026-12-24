import { describe, expect, it } from "vitest";
import { isIndexable } from "@/data/indexing";
import { kindOf, readableSize, toolsForKind } from "@/lib/file-kind";
import { isFresh } from "@/lib/handoff";

const kind = (name: string, type = "") => kindOf({ name, type });

describe("kindOf", () => {
  it("tells PDFs, images and Takeout files apart by name, whatever the case", () => {
    expect(["Scan.PDF", "IMG_0012.HEIC", "photo.jpeg"].map((name) => kind(name))).toEqual(["pdf", "image", "image"]);
    expect(["takeout-20261219.zip", "takeout.tgz", "takeout.tar.gz", "watch-history.json", "watch-history.html"].map((name) => kind(name)))
      .toEqual(["takeout", "takeout", "takeout", "takeout", "takeout"]);
  });

  it("tells the exports apart by the names their makers give them", () => {
    expect(["instagram-ana-2026-12-24.zip", "followers_1.json", "following.html"].map((name) => kind(name))).toEqual(["followers", "followers", "followers"]);
    expect(["WhatsApp Chat - Ana.zip", "Conversa do WhatsApp com Ana.txt", "_chat.txt", "notes.txt"].map((name) => kind(name))).toEqual(["chat", "chat", "chat", "chat"]);
    expect(kind("download (3).zip")).toBe("archive");
  });

  it("knows a video", () => {
    expect(["IMG_0042.MOV", "clip.mp4", "screen.webm"].map((name) => kind(name))).toEqual(["video", "video", "video"]);
  });

  it("falls back on the type for a file with no extension", () => {
    expect(kind("recording", "video/mp4")).toBe("video");
    expect(kind("scan", "application/pdf")).toBe("pdf");
    expect(kind("clipboard", "image/png")).toBe("image");
  });

  it("knows nothing about other files", () => {
    expect(["letter.docx", "song.mp3", "zip"].map((name) => kind(name))).toEqual([null, null, null]);
  });

  it("only ever offers tools the site links to", () => {
    expect(Object.values(toolsForKind).flat().every(isIndexable)).toBe(true);
  });
});

describe("readableSize", () => {
  it("writes a size the way a file manager does", () => {
    expect([0, 900, 999, 1000, 1536, 999_999, 3_355_443, 9_960_000, 262_144_000].map(readableSize)).toEqual(["0 bytes", "900 bytes", "999 bytes", "1.0 KB", "1.6 KB", "1.0 MB", "3.4 MB", "10.0 MB", "263 MB"]);
  });
});

describe("isFresh", () => {
  it("throws away a file nobody collected within two minutes", () => {
    expect(isFresh(0, 119_000)).toBe(true);
    expect(isFresh(0, 120_000)).toBe(false);
  });
});
