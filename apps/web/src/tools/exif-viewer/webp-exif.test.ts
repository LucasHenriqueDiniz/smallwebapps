import exifr from "exifr";
import { describe, expect, it } from "vitest";
import { isWebp, webpExif } from "./webp-exif";

const text = (value: string) => new TextEncoder().encode(value);

function join(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const joined = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    joined.set(part, offset);
    offset += part.length;
  }
  return joined;
}

function uint32(value: number): Uint8Array {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value, true);
  return bytes;
}

function chunk(name: string, content: Uint8Array): Uint8Array {
  return join(text(name), uint32(content.length), content, new Uint8Array(content.length % 2));
}

function webp(...chunks: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const body = join(text("WEBP"), ...chunks);
  return join(text("RIFF"), uint32(body.length), body);
}

/** A TIFF block with a camera make and the position 40°30'0"N, 74°15'0"W. */
function tiffWithGps(): Uint8Array {
  const ASCII = 2, LONG = 4, RATIONAL = 5;
  const GPS_IFD = 38, LATITUDE = 92, LONGITUDE = 116;
  const entry = (tag: number, type: number, count: number, value: Uint8Array) => {
    const head = new Uint8Array(8);
    const view = new DataView(head.buffer);
    view.setUint16(0, tag, true);
    view.setUint16(2, type, true);
    view.setUint32(4, count, true);
    return join(head, value);
  };
  const degrees = (...values: number[]) => join(...values.flatMap((value) => [uint32(value), uint32(1)]));
  return join(
    text("II*\0"), uint32(8),
    new Uint8Array([2, 0]), // IFD0
    entry(0x010f, ASCII, 4, text("Cam\0")),
    entry(0x8825, LONG, 1, uint32(GPS_IFD)),
    uint32(0),
    new Uint8Array([4, 0]), // GPS IFD
    entry(1, ASCII, 2, text("N\0\0\0")),
    entry(2, RATIONAL, 3, uint32(LATITUDE)),
    entry(3, ASCII, 2, text("W\0\0\0")),
    entry(4, RATIONAL, 3, uint32(LONGITUDE)),
    uint32(0),
    degrees(40, 30, 0),
    degrees(74, 15, 0),
  );
}

const position = { Make: "Cam", latitude: 40.5, longitude: -74.25 };

describe("webpExif", () => {
  it("hands exifr the camera and the position", async () => {
    const file = webp(chunk("VP8X", new Uint8Array(10)), chunk("EXIF", tiffWithGps()));
    expect(await exifr.parse(webpExif(file)!)).toMatchObject(position);
  });

  it("steps over the padding of an odd-sized chunk", async () => {
    const file = webp(chunk("VP8 ", new Uint8Array(7)), chunk("EXIF", tiffWithGps()));
    expect(await exifr.parse(webpExif(file)!)).toMatchObject(position);
  });

  it("drops the prefix some converters copy from the JPEG", async () => {
    const file = webp(chunk("EXIF", join(text("Exif\0\0"), tiffWithGps())));
    expect(await exifr.parse(webpExif(file)!)).toMatchObject(position);
  });

  it("answers null when the file has no EXIF chunk", () => {
    expect(webpExif(webp(chunk("VP8 ", new Uint8Array(8))))).toBeNull();
  });

  it("answers null when the EXIF chunk was emptied", () => {
    expect(webpExif(webp(chunk("EXIF", new Uint8Array(0))))).toBeNull();
    expect(webpExif(webp(chunk("EXIF", text("Exif\0\0"))))).toBeNull();
  });
});

describe("isWebp", () => {
  it("goes by the content", async () => {
    expect(await isWebp(new Blob([webp(chunk("VP8 ", new Uint8Array(8)))]))).toBe(true);
    expect(await isWebp(new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])]))).toBe(false);
  });
});
