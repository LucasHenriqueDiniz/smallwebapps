import { unzlibSync } from "fflate";
import { PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { cleaned, oneBit } from "./clean";
import { flatSize, paperFor, placeOn, pointsOf } from "./page-size";
import type { Quad } from "./quad";
import { writePdf, type ScanPage } from "./write-pdf";

const A4 = 210 / 297;
const sizes = (pdf: PDFDocument) => pdf.getPages().map((page) => [page.getWidth(), page.getHeight()].map(Math.round));
const streamsOf = (pdf: PDFDocument) => pdf.context.enumerateIndirectObjects().flatMap(([, object]) => (object instanceof PDFRawStream ? [object] : []));
const images = (pdf: PDFDocument) => streamsOf(pdf).filter((stream) => stream.dict.get(PDFName.of("Subtype")) === PDFName.of("Image"));
const drawing = (pdf: PDFDocument) => streamsOf(pdf).filter((stream) => !images(pdf).includes(stream)).map((stream) => new TextDecoder().decode(unzlibSync(stream.contents))).join("\n");

const jpegPage = async (width: number, height: number, ratio: number): Promise<ScanPage> => ({
  width,
  height,
  ratio,
  jpeg: new Uint8Array(await sharp({ create: { width, height, channels: 3, background: "#fff" } }).jpeg().toBuffer()),
});

describe("the size of a page", () => {
  it("is the paper chosen, turned the way the sheet lies", () => {
    expect(paperFor(A4, "letter")).toEqual({ width: 215.9, height: 279.4 });
    expect(paperFor(1 / A4, "a4")).toEqual({ width: 297, height: 210 });
    expect(paperFor(215.9 / 279.4, "sheet")).toEqual({ width: 215.9, height: 279.4 });
    expect(paperFor(0.25, "sheet")).toEqual({ width: 74.25, height: 297 });
  });

  it("holds the picture as large as it fits, in the middle", () => {
    expect(placeOn({ width: 200, height: 300 }, 1)).toEqual({ x: 0, y: 50, width: 200, height: 200 });
    expect(placeOn({ width: 200, height: 100 }, 1)).toEqual({ x: 50, y: 0, width: 100, height: 100 });
  });

  it("gives an A4 sheet 200 dots to the inch, and no more than its photo can carry", () => {
    const big: Quad = [{ x: 0, y: 0 }, { x: 2100, y: 0 }, { x: 2100, y: 2970 }, { x: 0, y: 2970 }];
    expect(flatSize(big, 2100, 2970, "sheet")).toMatchObject({ width: 1654, height: 2339 });
    expect(flatSize(big, 2100, 2970, "sheet", 1000)).toMatchObject({ width: 707, height: 1000 });
    const small = big.map(({ x, y }) => ({ x: x / 4, y: y / 4 })) as Quad;
    expect(flatSize(small, 525, 743, "sheet").height).toBe(Math.round(742.5 * 1.2));
  });
});

describe("the PDF", () => {
  it("has a page for each sheet, in the order given and at its own size", async () => {
    const pages = [await jpegPage(707, 1000, A4), await jpegPage(1000, 707, 1 / A4), await jpegPage(500, 1000, 0.5)];
    const pdf = await PDFDocument.load(await writePdf(pages, "sheet"));
    expect(sizes(pdf)).toEqual([[595, 842], [842, 595], [421, 842]]);
    expect(images(pdf)).toHaveLength(3);
    expect(drawing(pdf)).toContain(`${pointsOf(297)} 0 0`);
  });

  it("fits a sheet of another shape on the paper chosen", async () => {
    const pdf = await PDFDocument.load(await writePdf([await jpegPage(500, 1000, 0.5)], "letter"));
    expect(sizes(pdf)).toEqual([[612, 792]]);
    expect(drawing(pdf)).toContain("396 0 0 792 0 0 cm");
  });

  it("holds black and white as one bit a pixel, ten pages in well under a megabyte", async () => {
    const data = new Uint8ClampedArray(1654 * 2339 * 4);
    for (let y = 0; y < 2339; y++) for (let x = 0; x < 1654; x++) data.fill(y % 40 < 14 && x % 23 > 9 && x > 150 && x < 1500 ? 30 : 225, (y * 1654 + x) * 4, (y * 1654 + x) * 4 + 3);
    const bits = oneBit(cleaned({ data, width: 1654, height: 2339 }, "bw"));
    const bytes = await writePdf(Array.from({ length: 10 }, () => ({ width: 1654, height: 2339, ratio: A4, bits })), "a4");
    expect(bytes.length).toBeLessThan(1_000_000);

    const pdf = await PDFDocument.load(bytes);
    const [image] = images(pdf);
    expect(["Width", "Height", "BitsPerComponent", "ColorSpace"].map((key) => String(image.dict.get(PDFName.of(key))))).toEqual(["1654", "2339", "1", "/DeviceGray"]);
    expect(unzlibSync(image.contents)).toEqual(bits);
    expect(drawing(pdf)).toMatch(/595\.27\d* 0 0 841\.88\d* 0 0 cm/);
  // Ten pages of four million pixels each take a few seconds on a busy machine.
  }, 30_000);
});
