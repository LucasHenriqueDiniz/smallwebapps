import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { PDFDocument, PDFName, PDFString } from "pdf-lib";
import type { PDFPageProxy } from "pdfjs-dist";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { hasUndecodedImage, openPdf } from "@/lib/open-pdf";
import { publishPdfjsAssets } from "../../integrations/pdfjs-assets";

// Node needs the legacy build. Loading its worker here also keeps pdf.js from
// looking for the worker file, whose address only exists once Vite bundles it.
vi.mock("pdfjs-dist", async () => {
  // @ts-expect-error The package has no types for its worker.
  await import("pdfjs-dist/legacy/build/pdf.worker.mjs");
  return import("pdfjs-dist/legacy/build/pdf.mjs");
});

const WIDTH = 48;
const HEIGHT = 32;
const SQUARE_PIXELS = 192;

/** One drawing in three formats: a black 16 x 12 rectangle on a white 48 x 32 page. */
const SCANS = {
  CCITTFaxDecode: "/MwX/////8f/8AEAEA==",
  JBIG2Decode:
    "AAAAADAAAQAAABMAAAAwAAAAIAAAAAAAAAAAAAAAAAAAASYAAQAAAB8AAAAwAAAAIAAAAAAAAAAAAAH8zBf/////x//wAQAQ",
  JPXDecode:
    "/0//UQApAAAAAAAwAAAAIAAAAAAAAAAAAAAAMAAAACAAAAAAAAAAAAABAAEB/1IADAAAAAEAAAQEAAH/XAAEQAj/ZAAlAAFDcmVhdGVkIGJ5IE9wZW5KUEVHIHZlcnNpb24gMi41LjT/kAAKAAAAAAAaAAH/k9VApkWNmZbWVgJngP/Z",
};

async function onePagePdf(resources: (doc: PDFDocument) => object, content: string) {
  const doc = await PDFDocument.create();
  const { node } = doc.addPage([WIDTH, HEIGHT]);
  node.set(PDFName.of("Resources"), doc.context.obj(resources(doc) as never));
  node.set(PDFName.of("Contents"), doc.context.register(doc.context.stream(content)));
  return doc.save();
}

function scanPdf(filter: keyof typeof SCANS, data = Buffer.from(SCANS[filter], "base64")) {
  const pixels = filter === "JPXDecode" ? {} : { ColorSpace: "DeviceGray", BitsPerComponent: 1 };
  const fax = { DecodeParms: { K: -1, Columns: WIDTH, Rows: HEIGHT } };
  const dict = {
    Type: "XObject",
    Subtype: "Image",
    Width: WIDTH,
    Height: HEIGHT,
    Filter: filter,
    ...pixels,
    ...(filter === "CCITTFaxDecode" ? fax : {}),
  };
  return onePagePdf(
    ({ context }) => ({ XObject: { Scan: context.register(context.stream(new Uint8Array(data), dict)) } }),
    `${WIDTH} 0 0 ${HEIGHT} 0 0 cm /Scan Do`,
  );
}

/** Opens the PDF and waits for its only image, which arrives after the operations. */
async function readScan(pdf: Uint8Array) {
  const page = await (await openPdf(pdf)).getPage(1);
  const operations = await page.getOperatorList();
  const { OPS } = await import("pdfjs-dist");
  const id: string = operations.argsArray[operations.fnArray.indexOf(OPS.paintImageXObject)][0];
  const image = await new Promise<DecodedImage | null>((resolve) => page.objs.get(id, resolve));
  return { page, operations, image };
}

interface DecodedImage {
  data: Uint8Array;
}

/** One bit a pixel for the two fax formats, whole bytes with the color first for the other. */
function blackPixels({ data }: DecodedImage) {
  const pixels = WIDTH * HEIGHT;
  const channels = data.length / pixels;
  const isBlack = (i: number) =>
    channels < 1 ? !(data[i >> 3] & (0x80 >> (i % 8))) : data[i * channels] === 0;
  return Array.from({ length: pixels }, (_, i) => i).filter(isBlack).length;
}

async function pageText(page: PDFPageProxy) {
  const { items } = await page.getTextContent();
  return items.map((item) => ("str" in item ? item.str : "")).join("");
}

let publicDir: string;

beforeAll(async () => {
  publicDir = await fs.mkdtemp(path.join(tmpdir(), "pdfjs-assets-"));
  await publishPdfjsAssets(publicDir);
  // In Node pdf.js reads its files from disk. Its addresses are site paths, so
  // they are looked up in the folder the site publishes them from.
  const readFile = fs.readFile;
  vi.spyOn(fs, "readFile").mockImplementation(((file: string, ...rest: []) =>
    readFile(file.startsWith("/pdfjs/") ? path.join(publicDir, file) : file, ...rest)) as typeof readFile);
});

afterAll(async () => {
  vi.restoreAllMocks();
  await fs.rm(publicDir, { recursive: true });
});

describe("openPdf", () => {
  it.each(Object.keys(SCANS) as (keyof typeof SCANS)[])("decodes a %s scan", async (filter) => {
    const { page, operations, image } = await readScan(await scanPdf(filter));
    expect(image && blackPixels(image)).toBe(SQUARE_PIXELS);
    expect(await hasUndecodedImage(page, operations)).toBe(false);
  });

  it("reads Japanese text whose character map is not in the file", async () => {
    const pdf = await onePagePdf(({ context }) => {
      const descendant = context.register(
        context.obj({
          Type: "Font",
          Subtype: "CIDFontType0",
          BaseFont: "HeiseiMin-W3",
          CIDSystemInfo: { Registry: PDFString.of("Adobe"), Ordering: PDFString.of("Japan1"), Supplement: 2 },
        }),
      );
      const font = { Type: "Font", Subtype: "Type0", BaseFont: "HeiseiMin-W3", Encoding: "90ms-RKSJ-H" };
      return { Font: { F: context.obj({ ...font, DescendantFonts: [descendant] }) } };
    }, "BT /F 8 Tf 2 12 Td <93FA967B8CEA> Tj ET");
    expect(await pageText(await (await openPdf(pdf)).getPage(1))).toBe("日本語");
  });
});

describe("hasUndecodedImage", () => {
  it("reports an image pdf.js gave up on", async () => {
    const { page, operations, image } = await readScan(await scanPdf("JPXDecode", Buffer.alloc(64, 7)));
    expect(image).toBeNull();
    expect(await hasUndecodedImage(page, operations)).toBe(true);
  });
});

describe("publishPdfjsAssets", () => {
  it("drops the files of a version that is no longer installed", async () => {
    await fs.mkdir(path.join(publicDir, "pdfjs/1.0.0"));
    await publishPdfjsAssets(publicDir);
    expect(await fs.readdir(path.join(publicDir, "pdfjs"))).toHaveLength(1);
  });
});
