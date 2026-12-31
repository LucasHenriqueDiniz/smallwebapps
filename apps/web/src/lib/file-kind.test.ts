import { describe, expect, it } from "vitest";
import { isIndexable } from "@/data/indexing";
import { acceptOf, kindOf, OPENS, opens, readableSize, toolsFor, type FileTool } from "@/lib/file-kind";
import { isFresh } from "@/lib/handoff";

const kind = (name: string, type = "") => kindOf({ name, type });

describe("kindOf", () => {
  it("tells PDFs, images and Takeout files apart by name, whatever the case", () => {
    expect(["Scan.PDF", "IMG_0012.HEIC", "photo.jpeg"].map((name) => kind(name))).toEqual(["pdf", "image", "image"]);
    expect(["takeout-20261219.zip", "takeout.tgz", "takeout.tar.gz", "watch-history.json", "watch-history.html", "watch-history.htm"].map((name) => kind(name)))
      .toEqual(Array(6).fill("takeout"));
  });

  it("tells the exports apart by the names their makers give them", () => {
    expect(["instagram-ana-2026-12-24.zip", "followers_1.json", "following.html"].map((name) => kind(name))).toEqual(["followers", "followers", "followers"]);
    expect(["WhatsApp Chat - Ana.zip", "Conversa do WhatsApp com Ana.txt", "_chat.txt", "notes.txt"].map((name) => kind(name))).toEqual(["chat", "chat", "chat", "chat"]);
    expect(kind("download (3).zip")).toBe("archive");
  });

  it("knows what Spotify sends, zipped or loose", () => {
    const names = ["my_spotify_data.zip", "Streaming_History_Audio_2015-2016_1.json", "Streaming_History_Video_2024.json", "StreamingHistory_music_0.json", "StreamingHistory0.json", "endsong_0.json"];
    expect(names.map((name) => kind(name))).toEqual(Array(names.length).fill("listening"));
    expect(toolsFor({ name: "my_spotify_data.zip", type: "application/zip" })).toEqual(["spotify-history"]);
    expect([kind("watch-history.json"), kind("data.json")]).toEqual(["takeout", "takeout"]);
    expect(toolsFor({ name: "download.zip", type: "" })).toContain("spotify-history");
  });

  it("lets a WhatsApp chat keep its name when Spotify is in it", () => {
    const names = ["WhatsApp Chat - Spotify Family.zip", "Conversa do WhatsApp com Spotify.zip", "my_spotify_data (1).zip", "about spotify.zip"];
    expect(names.map((name) => kind(name))).toEqual(["chat", "chat", "listening", "archive"]);
    expect(toolsFor({ name: names[0], type: "" })).toEqual(["whatsapp-chat-viewer"]);
  });

  it("knows a video", () => {
    expect(["IMG_0042.MOV", "clip.mp4", "screen.webm"].map((name) => kind(name))).toEqual(["video", "video", "video"]);
  });

  it("knows a sound, a voice note of WhatsApp included", () => {
    expect(["song.MP3", "Recording.m4a", "a.aac", "a.wav", "a.ogg", "WhatsApp Audio 2026.opus", "a.flac"].map((name) => kind(name))).toEqual(Array(7).fill("audio"));
    expect([kind("voice", "audio/mpeg"), kind("memo", "audio/x-m4a")]).toEqual(["audio", "audio"]);
  });

  it("knows a contacts file", () => {
    expect([kind("Contacts.VCF"), kind("card.vcard"), kind("shared", "text/x-vcard")]).toEqual(["contacts", "contacts", "contacts"]);
    expect(toolsFor({ name: "all.vcf", type: "" })).toEqual(["vcf-to-csv"]);
  });

  it("offers to turn a HEIC into a JPG before anything else", () => {
    expect(toolsFor({ name: "IMG_0012.HEIC", type: "" })[0]).toBe("heic-to-jpg");
  });

  it("knows an email file, by name or by type", () => {
    expect(["offer.EML", "Re_ lunch.msg", "winmail.dat", "part.tnef"].map((name) => kind(name))).toEqual(["email", "email", "email", "email"]);
    expect(kind("attachment", "application/ms-tnef")).toBe("email");
    expect(kind("message", "message/rfc822")).toBe("email");
    expect(toolsFor({ name: "winmail.dat", type: "" })).toEqual(["email-file-viewer"]);
    expect(kind("archive.pst")).toBeNull();
  });

  it("falls back on the type for a file with no extension", () => {
    expect(kind("recording", "video/mp4")).toBe("video");
    expect(kind("scan", "application/pdf")).toBe("pdf");
    expect(kind("clipboard", "image/png")).toBe("image");
  });

  it("knows nothing about other files", () => {
    expect(["letter.docx", "song.wma", "zip", "old.avi"].map((name) => kind(name))).toEqual([null, null, null, null]);
    expect(kind("old.avi", "video/x-msvideo")).toBeNull();
  });
});

describe("toolsFor", () => {
  const offered = (name: string, type = "") => toolsFor({ name, type });
  const pairs = Object.entries(OPENS).flatMap(([tool, endings]) => endings.map((ending) => ({ tool: tool as FileTool, name: `file.${ending}` })));

  it("only knows tools the site links to", () => {
    expect(Object.keys(OPENS).every(isIndexable)).toBe(true);
  });

  it("offers a file only to tools that open it", () => {
    for (const { name } of pairs) {
      expect(kind(name)).not.toBeNull();
      expect(offered(name).length).toBeGreaterThan(0);
      expect(offered(name).every((tool) => opens(tool, { name, type: "" }))).toBe(true);
    }
  });

  it("does not send a photo to a tool that cannot read its format", () => {
    expect(offered("scan.tiff")).toEqual(["exif-viewer"]);
    expect(offered("cat.gif")).toEqual(["blur-photo", "image-to-text"]);
    expect(offered("IMG_0012.HEIC")).not.toContain("image-to-text");
  });

  it("offers a portrait to the passport tool, and not a GIF or a TIFF", () => {
    expect(offered("me.jpg")).toContain("passport-photo");
    expect(offered("IMG_0012.HEIC")).toContain("passport-photo");
    expect([...offered("cat.gif"), ...offered("scan.tiff")]).not.toContain("passport-photo");
  });

  it("offers a photo of a sheet to the scanning tool, and keeps PDFs away from it", () => {
    expect(offered("letter.jpg")).toContain("photo-to-scan");
    expect(offered("IMG_0012.HEIC")).toContain("photo-to-scan");
    expect(offered("scan.pdf")).not.toContain("photo-to-scan");
    expect(kind("letter.jpg")).toBe("image");
  });

  it("offers a video to both video tools and a sound to the cutter", () => {
    expect(offered("holiday.mov")).toEqual(["compress-video", "trim-video"]);
    expect(offered("interview.mp3")).toEqual(["audio-cutter"]);
  });

  it("goes by the name of an export, and offers a zip without one to all of them", () => {
    expect(["takeout-1.zip", "followers_1.htm", "pending_follow_requests.json", "WhatsApp Chat - Ana.zip"].map((name) => offered(name)))
      .toEqual([["tubetrace"], ["instagram-unfollowers"], ["instagram-unfollowers"], ["whatsapp-chat-viewer"]]);
    expect(offered("download (3).zip")).toEqual(["tubetrace", "instagram-unfollowers", "whatsapp-chat-viewer", "spotify-history"]);
  });
});

describe("acceptOf", () => {
  it("lists every ending of the tool in its file picker", () => {
    expect(acceptOf("tubetrace")).toBe(".zip,.tgz,.gz,.json,.html,.htm,application/zip,application/x-zip-compressed,application/json,text/html");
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
