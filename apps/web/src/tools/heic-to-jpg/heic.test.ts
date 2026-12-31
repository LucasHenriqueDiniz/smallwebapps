/**
 * The fixtures were made on a Mac from one 96 by 64 picture whose corners are red,
 * green, blue and yellow. With heif-enc (x265): plain, turned (--rotate-cw 90),
 * sideways (from a JPEG with orientation 6), exif (a JPEG with camera "Test", a
 * date and a position in the ocean), tiles (--cut-tiles 64), burst (two pictures)
 * and p3-x265 and p3-nclx (the picture converted to Display P3, with its profile
 * or only numbered). With Apple's encoder (sips): apple and p3-apple.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import exifr from "exifr";
import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";
import { heicToJpg } from "@/data/catalog/heic-to-jpg";
import { asciiBytes, joinBytes } from "@/lib/bytes";
import { heifExif, heifKind } from "@/lib/heif";
import { writeJpg } from "./canvas";
import { onWhite, p3ToSrgb } from "./colour";
import { photoDecoder, type Libheif, type Pixels } from "./decode";
import { fitsInJpeg, uprightTiff, withExif } from "./exif";
import { inspect, isDisplayP3, otherPictures } from "./inspect";
import { fileOf, headline, jpgName } from "./output";

const require = createRequire(import.meta.url);
const build = require("libheif-js/libheif-wasm/libheif.js") as (settings: { wasmBinary: Buffer }) => Libheif;
const decode = photoDecoder(build({ wasmBinary: readFileSync(require.resolve("libheif-js/libheif-wasm/libheif.wasm")) }));
const fixture = (name: string) => new Uint8Array(readFileSync(new URL(`./fixtures/${name}.heic`, import.meta.url)));

const [RED, GREEN, BLUE, YELLOW] = [[230, 30, 40], [30, 200, 60], [30, 60, 220], [240, 210, 20]];
/** What the four colours are called in Display P3, as ColorSync converts them. */
const P3_RED = [210, 50, 48];

/** The colour in the middle of each quarter: top left, top right, bottom left, bottom right. */
function corners({ data, width, height }: Pixels): number[][] {
  return [[1, 1], [3, 1], [1, 3], [3, 3]].map(([x, y]) => {
    const at = (Math.floor((height * y) / 4) * width + Math.floor((width * x) / 4)) * 4;
    return [...data.subarray(at, at + 3)];
  });
}

function expectColours(found: number[][], wanted: number[][], within = 8) {
  const apart = found.map((colour, i) => Math.max(...colour.map((value, channel) => Math.abs(value - wanted[i][channel]))));
  expect(apart.every((gap) => gap <= within), JSON.stringify(found)).toBe(true);
}

describe("the pixels", () => {
  it.each([["plain"], ["tiles"], ["burst"], ["exif"], ["apple"]])("of %s come whole and the right way up", async (name) => {
    const pixels = await decode(fixture(name));
    expect([pixels.width, pixels.height]).toEqual([96, 64]);
    expectColours(corners(pixels), [RED, GREEN, BLUE, YELLOW]);
  });

  it.each([["turned"], ["sideways"]])("of %s are turned a quarter to the right", async (name) => {
    const pixels = await decode(fixture(name));
    expect([pixels.width, pixels.height]).toEqual([64, 96]);
    expectColours(corners(pixels), [BLUE, RED, YELLOW, GREEN]);
  });

  it("are refused when the file is cut short", async () => {
    await expect(decode(fixture("plain").subarray(0, 300))).rejects.toThrow();
  });
});

describe("colour", () => {
  it.each([["p3-apple"], ["p3-x265"], ["p3-nclx"]])("of %s is read as Display P3 and converts back to sRGB", async (name) => {
    const bytes = fixture(name);
    expect(isDisplayP3(bytes)).toBe(true);
    const pixels = await decode(bytes);
    expectColours(corners(pixels).slice(0, 1), [P3_RED]);
    p3ToSrgb(pixels.data);
    expectColours(corners(pixels), [RED, GREEN, BLUE, YELLOW]);
  });

  it.each([["plain"], ["apple"], ["exif"]])("of %s is not", (name) => {
    expect(isDisplayP3(fixture(name))).toBe(false);
  });

  it("puts what is see-through on white", () => {
    const data = Uint8ClampedArray.of(0, 0, 0, 0, 200, 100, 0, 255, 0, 0, 0, 128);
    onWhite(data);
    expect([...data]).toEqual([255, 255, 255, 255, 200, 100, 0, 255, 127, 127, 127, 255]);
  });
});

describe("the notes", () => {
  async function jpgWithNotesOf(name: string) {
    const bytes = fixture(name);
    const { data, width, height } = await decode(bytes);
    const jpg = await sharp(Buffer.from(data.buffer), { raw: { width, height, channels: 4 } }).jpeg().toBuffer();
    const found = heifExif(bytes)!;
    expect(fitsInJpeg(found)).toBe(true);
    const written = withExif(new Blob([jpg as BlobPart]), uprightTiff(found));
    return Buffer.from(await written.arrayBuffer());
  }

  it("go into the JPG with the camera, the date and the place", async () => {
    const jpg = await jpgWithNotesOf("exif");
    const notes = await exifr.parse(jpg, { gps: true });
    expect(notes).toMatchObject({ Make: "Test", Model: "Camera", latitude: -30, longitude: -120 });
    expect(notes.DateTimeOriginal.getFullYear()).toBe(2026);
    expect((await sharp(jpg).metadata()).width).toBe(96);
  });

  it("say upright, because the pixels are already turned", async () => {
    const before = await exifr.orientation(Buffer.from(heifExif(fixture("sideways"))!));
    expect(before).toBe(6);
    const jpg = await jpgWithNotesOf("sideways");
    expect((await sharp(jpg).metadata()).orientation).toBe(1);
  });

  it("are absent from a photo that had none", () => {
    expect(heifExif(fixture("plain"))).toBeNull();
  });
});

describe("what a file is", () => {
  const told = (bytes: Uint8Array) => {
    const found = inspect(bytes);
    return found.kind === "refused" ? found.problem : found.kind;
  };
  /** A first box with these names in it. */
  const ftyp = (...brands: string[]) => {
    const text = `ftyp${brands[0]}\0\0\0\0${brands.slice(1).join("")}`;
    return joinBytes([Uint8Array.of(0, 0, 0, text.length + 4), asciiBytes(text)]);
  };

  it("goes by the first bytes", async () => {
    const image = sharp({ create: { width: 8, height: 8, channels: 3, background: "red" } });
    expect(told(fixture("apple"))).toBe("heic");
    expect(told(await image.jpeg().toBuffer())).toBe("jpeg");
    expect(told(await image.png().toBuffer())).toMatch("This is a PNG");
    expect(told(await image.avif().toBuffer())).toMatch("This is an AVIF");
    expect(told(asciiBytes("GIF89a and so on"))).toMatch("not a HEIC photo");
    expect(told(new Uint8Array())).toMatch("could not be read");
  });

  it("is damaged when it ends before its picture does, which Safari would draw anyway", () => {
    for (const name of ["plain", "tiles", "apple", "burst"]) {
      const bytes = fixture(name);
      expect([told(bytes), told(bytes.subarray(0, bytes.length - 40))]).toEqual(["heic", expect.stringMatching("damaged")]);
    }
  });

  it("knows the names a HEIC gives itself", () => {
    expect(["heic", "heix", "hevc", "mif1", "msf1"].map((brand) => heifKind(ftyp(brand)))).toEqual(Array(5).fill("heic"));
    expect(heifKind(ftyp("mif1", "miaf", "avif"))).toBe("avif");
    expect(heifKind(ftyp("mif1", "heic", "avif"))).toBe("heic");
    expect([heifKind(ftyp("isom", "mp42")), heifKind(ftyp("qt  "))]).toEqual([null, null]);
  });

  it("counts the other pictures of a burst, and not the tiles of one picture", () => {
    expect(["burst", "tiles", "plain", "apple", "p3-apple", "exif"].map((name) => otherPictures(fixture(name)))).toEqual([1, 0, 0, 0, 0, 0]);
  });
});

describe("what is saved", () => {
  const original = new File(["x".repeat(10)], "IMG_0412.HEIC");
  const photo = { original, problem: null, jpg: new Blob(), thumbnail: null, kept: new Blob(["with notes"]), bare: new Blob(["bare"]), size: null, isSmaller: false, remarks: [] };

  it("takes the name of the photo, as a JPG", () => {
    expect(["IMG_0412.HEIC", "my.trip.heif", "photo", ".heic"].map(jpgName)).toEqual(["IMG_0412.jpg", "my.trip.jpg", "photo.jpg", "photo.jpg"]);
  });

  it("has the notes or not, as chosen", async () => {
    expect(await fileOf(photo, true).text()).toBe("with notes");
    expect(await fileOf(photo, false).text()).toBe("bare");
  });

  it("is counted in the headline, with what failed", () => {
    expect(headline([photo])).toBe("1 JPG is ready");
    expect(headline([photo, photo, { original, problem: "no" }])).toBe("2 JPGs are ready, 1 file was not converted");
  });
});

describe("the canvas", () => {
  /** Writes down what is painted on it, and says it can hold sRGB only, as Firefox does. */
  function fakeCanvas(painted: string[]) {
    const context = {
      fillStyle: "",
      fillRect: (x: number, y: number, width: number, height: number) => void painted.push(`${context.fillStyle} ${x},${y},${width},${height}`),
      drawImage: () => void painted.push("picture"),
      getContextAttributes: () => ({ colorSpace: "srgb" }),
      getImageData: () => ({ data: [0, 0, 0, 255] }),
      clearRect: () => {},
    };
    return { width: 0, height: 0, getContext: () => context, toBlob: (done: (blob: Blob) => void) => done(new Blob()) };
  }

  // Safari opens a HEIC by itself, and a JPG made from a see-through picture is black where nothing was painted.
  it("is white under a picture the browser opened, before it is drawn", async () => {
    const painted: string[] = [];
    vi.stubGlobal("document", { createElement: () => fakeCanvas(painted) });
    vi.stubGlobal("ImageData", class {});
    try {
      await writeJpg({ width: 40, height: 30 } as ImageBitmap, false);
    } finally {
      vi.unstubAllGlobals();
    }
    expect(painted.slice(painted.indexOf("picture") - 1, painted.indexOf("picture") + 1)).toEqual(["#fff 0,0,40,30", "picture"]);
  });
});

describe("what the page promises", () => {
  it("does not say the Display P3 colors are kept, which Firefox cannot do", () => {
    expect(JSON.stringify(heicToJpg)).not.toMatch(/keeps the display p3|colors the phone saw/i);
  });
});
