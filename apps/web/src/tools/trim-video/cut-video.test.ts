import { readFileSync } from "node:fs";
import { ALL_FORMATS, BlobSource, EncodedPacketSink, Input } from "mediabunny";
import { describe, expect, it } from "vitest";
import { containerFor, trimmedName } from "./container";
import { cutVideo } from "./cut-video";
import { openVideo } from "./open-video";
import { keyFrameNote, leftOutNote } from "./words";

/**
 * The fixtures are 6 s of `testsrc` at 64 × 48 with a 440 Hz tone, a key frame every 2 s and a made-up place
 * in their tags: `ffmpeg -f lavfi -i testsrc=... -f lavfi -i sine=... -g 20 -keyint_min 20
 * -metadata location="+46.0207+007.7491/"`, as H.264 with AAC (`clip.mp4`) and VP9 with Opus (`clip.webm`).
 */
const fixture = (name: string) => new File([readFileSync(new URL(`./fixtures/${name}`, import.meta.url))], name);

async function look(file: File) {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  const tracks = await Promise.all((await input.getTracks()).map(async (track) => {
    const packet = (await new EncodedPacketSink(track).getFirstPacket())!;
    return { type: track.type, at: packet.timestamp, first: packet.type, end: await track.computeDuration() };
  }));
  return { tracks, tags: await input.getMetadataTags(), seconds: await input.computeDuration(), format: (await input.getFormat()).name };
}

describe.each(["mp4", "webm"])("cutVideo, %s", (ending) => {
  it("finds the key frame a copy has to start from", async () => {
    const video = await openVideo(fixture(`clip.${ending}`));
    expect([await video.keyBefore(2.5), await video.keyBefore(4), await video.keyBefore(0.3)]).toEqual([2, 4, 0]);
    expect(video.seconds).toBeGreaterThan(5.9);
    expect(video.frame).toBeCloseTo(0.1, 2);
    // Node has no encoder, so the exact cut is not on offer here.
    expect(video.canRecode).toBe(false);
    video.close();
  });

  it("copies from the key frame before the mark, with picture and sound in step", async () => {
    const source = await look(fixture(`clip.${ending}`));
    expect(Object.keys(source.tags.raw ?? {}).join().toLowerCase()).toMatch(/loci|location/);

    const result = (await cutVideo(fixture(`clip.${ending}`), { start: 2.5, end: 4.5 }))!;
    const cut = await look(result.file);
    expect([result.file.name, cut.format, result.leftOut]).toEqual([`clip-trimmed.${ending}`, ending === "mp4" ? "MP4" : "WebM", []]);
    expect(cut.tracks.map((track) => track.type)).toEqual(["video", "audio"]);
    const [picture, sound] = cut.tracks;
    expect(picture.first).toBe("key");
    // From 2.0, the key frame: picture and sound begin together, and nothing from before is in the file.
    expect(picture.at).toBeCloseTo(0, 2);
    expect(sound.at).toBeGreaterThanOrEqual(0);
    expect(sound.at).toBeLessThan(0.15);
    expect(Math.abs(picture.end - sound.end)).toBeLessThan(0.25);
    expect(result.seconds).toBeGreaterThanOrEqual(2.5);
    expect(result.seconds).toBeLessThan(2.95);
    expect(JSON.stringify(cut.tags)).not.toMatch(/loci|location|46\.02/i);
  });

  it("goes to the end of the file when the mark is there", async () => {
    const result = (await cutVideo(fixture(`clip.${ending}`), { start: 4, end: 6 }))!;
    expect(result.seconds).toBeGreaterThanOrEqual(1.95);
  });

  it("gives nothing back when it was stopped before it began", async () => {
    await expect(cutVideo(fixture(`clip.${ending}`), { start: 1, end: 3 }, { signal: AbortSignal.abort() })).resolves.toBeNull();
  });
});

describe("openVideo", () => {
  it("turns down what is not a video", async () => {
    await expect(openVideo(new File(["not a film"], "holiday.mp4"))).rejects.toMatchObject({ trouble: "not-a-video" });
  });
});

describe("containerFor", () => {
  it("keeps the kind of file it was", () => {
    expect([["a.mp4", "MP4"], ["a.M4V", "MP4"], ["a.3gp", "MP4"], ["a.MOV", "QuickTime File Format"], ["a.mov", "MP4"], ["a.mp4", "QuickTime File Format"], ["a.webm", "WebM"], ["a.mkv", "Matroska"], ["a.ts", "MPEG Transport Stream"]].map(([name, format]) => containerFor(name, format)))
      .toEqual(["mp4", "mp4", "mp4", "mov", "mov", "mp4", "webm", "mkv", null]);
  });

  it("names the copy after the original", () => {
    expect([trimmedName("holiday.MOV", "mov"), trimmedName("a.b.3gp", "mp4"), trimmedName(".mp4", "mp4")]).toEqual(["holiday-trimmed.mov", "a.b-trimmed.mp4", "video-trimmed.mp4"]);
  });
});

describe("words", () => {
  it("says where a copy will start when that is not the mark", () => {
    expect(keyFrameNote(13.2, 11.8, 1 / 30)).toBe("The copy starts at 0:11.8, 1.4 s before your mark. A video can only be cut there without writing it again.");
  });

  it("says nothing when the key frame is on the mark, to within a frame", () => {
    expect([keyFrameNote(10, 10, 1 / 30), keyFrameNote(10.03, 10, 1 / 30), keyFrameNote(0, 0.02, 1 / 30)]).toEqual([null, null, null]);
    expect(keyFrameNote(10.1, 10, 1 / 30)).not.toBeNull();
  });

  it("names a track that had to stay behind", () => {
    expect([leftOutNote([]), leftOutNote(["sound"]), leftOutNote(["sound", "picture"])])
      .toEqual(["", "One sound track could not be carried over, so the copy does not have it.", "2 tracks could not be carried over, so the copy does not have them."]);
  });
});
