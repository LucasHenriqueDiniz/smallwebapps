/**
 * Files that each got a covered word through, when pages without a box were
 * copied over. Nothing of the original is copied now, so none of it may be found.
 */
import { decodePDFRawStream, PDFDict, PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { FONT, holds, imageDigest, imagesIn, mark, raw, readsAnywhere, redactBytes, says, stream, type Objects } from "./test-files";

const SECRET = "482-11-9034";
const PIXELS = "SECRETPIXELS";
const utf16Hex = Buffer.from(SECRET, "utf16le").swap16().toString("hex");

/** Page 1 is the one with a box. Page 2 holds the secret, hidden in the way being tried. */
function file(content: string, { page = "", font = FONT, extra = [] as Objects, catalog = "", trailer = "" } = {}): Uint8Array {
  const image = (pixels: string) => stream(pixels, "/Type /XObject /Subtype /Image /Width 4 /Height 3 /ColorSpace /DeviceGray /BitsPerComponent 8");
  return raw([
    `<< /Type /Catalog /Pages 2 0 R ${catalog} >>`,
    "<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources 7 0 R /Contents 5 0 R >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources 7 0 R /Contents 6 0 R ${page} >>`,
    stream(says("page one")),
    stream(content),
    "<< /Font << /F1 8 0 R >> /XObject << /Scan 9 0 R /Bar 10 0 R >> >>",
    font,
    image(PIXELS),
    image("BLACKBLACKBL"),
    ...extra,
  ], trailer);
}

const words = says(SECRET);
const map = `/CIDInit /ProcSet findresource begin 12 dict begin begincmap 1 beginbfchar <41> <${utf16Hex}> endbfchar endcmap end end`;

const CASES: [string, Uint8Array, string][] = [
  ["a black picture over the words", file(`${words} q 200 0 0 40 40 690 cm /Bar Do Q`), SECRET],
  ["a thick black line through them", file(`${words} 24 w 0 G 40 705 m 200 705 l S`), SECRET],
  ["a black rounded rectangle over them", file(`${words} 0 g 40 690 m 190 690 l 200 690 200 700 200 710 c 200 720 190 720 180 720 c 40 720 l f`), SECRET],
  ["words painted white", file(`1 g ${words}`), SECRET],
  ["words for screen readers under a name spelled #54", file(`/Span << /Actual#54ext (${SECRET}) >> BDC ${says("see page one")} EMC`), SECRET],
  ["a link with the dashes encoded", file(says("x"), { page: "/Annots [<< /Type /Annot /Subtype /Link /Rect [0 0 0 0] /A << /S /URI /URI (https://a.test/?q=482%2D11%2D9034) >> >>]" }), "482%2D11%2D9034"],
  ["a font's list of letters that spells them", file(says("A"), { font: `${FONT.slice(0, -2)} /ToUnicode 11 0 R >>`, extra: [stream(map)] }), utf16Hex],
  ["a black picture over a scan both pages use", file("q 300 0 0 100 50 650 cm /Scan Do Q q 300 0 0 100 50 650 cm /Bar Do Q"), PIXELS],
];

describe("files that used to get a covered word through", () => {
  it.each(CASES)("%s", async (_, before, secret) => {
    // The word is in the original, or the case proves nothing.
    expect(Buffer.from(before).includes(secret)).toBe(true);
    const { bytes } = await redactBytes(before, [mark(1)]);
    for (const word of [secret, SECRET, PIXELS]) expect(await holds(bytes, word)).toBe(false);
    expect(await readsAnywhere(bytes)).not.toContain(SECRET);
    expect(await imagesIn(bytes)).not.toContain(imageDigest(Buffer.from(PIXELS)));
  });
});

/** Which of the few things a copy is made of this object is. */
function kindOf(object: unknown): string {
  if (object instanceof PDFRawStream) {
    if (object.dict.get(PDFName.of("Subtype")) === PDFName.of("Image")) return "picture";
    const text = Buffer.from(decodePDFRawStream(object).decode()).toString("latin1");
    // Without the moves, the names and the three other words, nothing is left.
    return text.replace(/(-?[\d.]+ ){6}cm|\/[\w.+-]+ Do|\bq\b|\bQ\b/g, "").trim() === "" ? "drawing" : "other stream";
  }
  return object instanceof PDFDict ? String(object.get(PDFName.of("Type"))).slice(1) : "other";
}

describe("what the copy is made of", () => {
  const everything = file(says(SECRET), {
    catalog: "/Outlines 11 0 R /Names << /Dests << /Names [(482-11-9034) [3 0 R /Fit]] >> /EmbeddedFiles << /Names [(a.txt) 13 0 R] >> >> /Metadata 15 0 R /AcroForm << /Fields [16 0 R] >>",
    page: `/Annots [16 0 R] /PieceInfo << /App << /Private (${SECRET}) >> >>`,
    extra: [
      "<< /Type /Outlines /First 12 0 R /Last 12 0 R /Count 1 >>",
      `<< /Title (${SECRET}) /Parent 11 0 R /Dest [3 0 R /Fit] >>`,
      "<< /Type /Filespec /F (a.txt) /EF << /F 14 0 R >> >>",
      stream(`attached ${SECRET}`, "/Type /EmbeddedFile"),
      stream(`<x:xmpmeta>${SECRET}</x:xmpmeta>`, "/Type /Metadata /Subtype /XML"),
      `<< /Type /Annot /Subtype /Widget /FT /Tx /T (id) /V (${SECRET}) /Rect [50 600 250 620] >>`,
    ],
    trailer: `/Info << /Title (${SECRET}) /Author (${SECRET}) >>`,
  });

  it("is a catalog, the pages, their pictures and what draws them", async () => {
    expect(await holds(everything, SECRET)).toBe(true);
    const { bytes } = await redactBytes(everything, [mark(1)]);
    expect(await holds(bytes, SECRET)).toBe(false);
    const doc = await PDFDocument.load(bytes, { updateMetadata: false });
    const kinds = [...new Set(doc.context.enumerateIndirectObjects().map(([, object]) => kindOf(object)))].sort();
    expect(kinds).toEqual(["Catalog", "Page", "Pages", "drawing", "picture"]);
    expect(doc.context.trailerInfo.Info).toBeUndefined();
  });
});
