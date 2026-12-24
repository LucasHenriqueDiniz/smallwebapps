import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { ascii, asciiBytes, joinBytes } from "@/lib/bytes";
import { cleanPhoto, formatOf, type PhotoFormat } from "./clean";
import { readNotes } from "./clean-file";

const SECRET = "Taken by Ana";

/** A photo of 40 by 24 with a place, a name and, for some, a note to turn it. */
function photo(format: PhotoFormat, orientation = 1): Promise<Buffer> {
  const pixels = Buffer.from(Array.from({ length: 40 * 24 * 3 }, (_, i) => (i * 7) % 256));
  const picture = sharp(pixels, { raw: { width: 40, height: 24, channels: 3 } }).withMetadata({ orientation }).withExifMerge({
    IFD0: { Artist: SECRET, Make: "Phone" },
    IFD3: { GPSLatitudeRef: "N", GPSLatitude: "46/1 1/1 0/1", GPSLongitudeRef: "E", GPSLongitude: "7/1 45/1 0/1" },
  });
  const as = { jpeg: () => picture.jpeg({ progressive: true }), png: () => picture.png(), webp: () => picture.webp(), heif: () => picture.avif() };
  return as[format]().toBuffer();
}

const drawn = (bytes: Uint8Array) => sharp(Buffer.from(bytes)).raw().toBuffer();
const holds = (bytes: Uint8Array, text: string) => Buffer.from(bytes).includes(text);

describe.each(["jpeg", "png", "webp", "heif"] as const)("%s", (format) => {
  it("loses every note and not one pixel", async () => {
    const before = await photo(format);
    expect(formatOf(before)).toBe(format);
    expect(await readNotes(before, format)).toMatchObject({ others: [SECRET], camera: "Phone", place: "46.0167° N, 7.7500° E" });

    const after = cleanPhoto(before, format);
    expect(holds(after, SECRET)).toBe(false);
    expect((await readNotes(after, format)).count).toBe(0);
    expect((await drawn(after)).equals(await drawn(before))).toBe(true);
  });
});

describe.each(["jpeg", "png", "webp"] as const)("%s saved on its side", (format) => {
  it("keeps the note that turns it, and only that one", async () => {
    const after = cleanPhoto(await photo(format, 6), format);
    expect((await readNotes(after, format)).count).toBe(0);
    expect((await sharp(Buffer.from(after)).metadata()).orientation).toBe(6);
  });
});

it("keeps the size of a HEIF file, because its parts point at each other by position", async () => {
  const before = await photo("heif");
  expect(cleanPhoto(before, "heif")).toHaveLength(before.length);
});

/** A box as HEIC and AVIF write them. */
const box = (name: string, content: string) => joinBytes([Uint8Array.of(0, 0, 0, content.length + 8), asciiBytes(name + content)]);

it("empties the boxes a phone adds to a HEIF, and whatever follows the last one", async () => {
  const plain = await photo("heif");
  const before = joinBytes([plain, box("mpvd", "a clip, GPS 46.0207"), box("uuid", "0123456789abcdef edited by Ana"), asciiBytes("zz loose end")]);
  const after = cleanPhoto(before, "heif");
  for (const text of ["46.0207", "edited by", "loose end"]) expect(holds(after, text)).toBe(false);
  expect((await drawn(after)).equals(await drawn(plain))).toBe(true);
});

it("goes by the first EXIF block when a JPEG has two", async () => {
  const [turned, upright] = [await photo("jpeg", 6), await photo("jpeg")];
  const second = upright.subarray(2, 4 + upright.readUInt16BE(4));
  const end = 4 + turned.readUInt16BE(4);
  const after = cleanPhoto(joinBytes([turned.subarray(0, end), second, turned.subarray(end)]), "jpeg");
  expect((await sharp(Buffer.from(after)).metadata()).orientation).toBe(6);
});

it("drops the thumbnail in a JFIF header, which may show what was cropped out", async () => {
  const plain = await sharp({ create: { width: 8, height: 8, channels: 3, background: "red" } }).jpeg().toBuffer();
  const header = joinBytes([Uint8Array.of(0xff, 0xe0, 0, 28), asciiBytes("JFIF\0"), Uint8Array.of(1, 2, 0, 0, 1, 0, 1, 2, 2), asciiBytes("cropped face")]);
  const rest = plain.subarray(ascii(plain, 6, 4) === "JFIF" ? 20 : 2);
  const after = cleanPhoto(joinBytes([plain.subarray(0, 2), header, rest]), "jpeg");
  expect(holds(after, "cropped")).toBe(false);
  expect((await sharp(Buffer.from(after)).metadata()).width).toBe(8);
});

it("says no to a WebP whose picture claims to run past the end, with the notes inside it", async () => {
  const before = Buffer.from(await photo("webp"));
  before.writeUInt32LE(before.length, before.indexOf("VP8 ") + 4);
  expect(() => cleanPhoto(before, "webp")).toThrow();
});

it("drops whatever comes after the picture, where phones put a clip", async () => {
  for (const format of ["jpeg", "png"] as const) {
    const before = joinBytes([await photo(format), asciiBytes("ftypmp42 a clip with sound")]);
    expect(holds(cleanPhoto(before, format), "a clip")).toBe(false);
  }
});

it("drops a comment in a JPEG and keeps its color profile", async () => {
  const plain = await sharp({ create: { width: 8, height: 8, channels: 3, background: "red" } }).withIccProfile("p3").jpeg().toBuffer();
  const comment = asciiBytes("made for a client");
  const segment = joinBytes([Uint8Array.of(0xff, 0xfe, 0, comment.length + 2), comment]);
  const after = cleanPhoto(joinBytes([plain.subarray(0, 2), segment, plain.subarray(2)]), "jpeg");
  expect(holds(after, "for a client")).toBe(false);
  expect(holds(after, "ICC_PROFILE")).toBe(true);
});

it("drops the prompt an image generator writes in a PNG", async () => {
  const before = Buffer.from(await photo("png"));
  const text = asciiBytes("tEXtparameters\0a cat, by night");
  const chunk = joinBytes([Uint8Array.of(0, 0, 0, text.length - 4), text, new Uint8Array(4)]);
  const headerEnd = 8 + 25;
  const after = cleanPhoto(joinBytes([before.subarray(0, headerEnd), chunk, before.subarray(headerEnd)]), "png");
  expect(holds(after, "by night")).toBe(false);
});

it("says no to a file cut in half instead of handing back half a photo", async () => {
  const png = await photo("png");
  expect(() => cleanPhoto(png.subarray(0, png.length / 2), "png")).toThrow();
  const jpeg = await photo("jpeg");
  for (const length of [3, 100, 300]) expect(() => cleanPhoto(jpeg.subarray(0, length), "jpeg")).toThrow();
});

it("goes by the content, not the name", () => {
  expect(formatOf(asciiBytes("GIF89a......"))).toBeNull();
  expect(formatOf(asciiBytes("....ftypheic"))).toBe("heif");
  expect(formatOf(asciiBytes("....ftypisom"))).toBeNull();
});
