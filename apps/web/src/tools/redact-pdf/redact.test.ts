import { PDFDocument, StandardFonts, PDFName, PDFString, PDFHexString } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { checkResult, CheckFailed } from "./check";
import { FONT, holds, imageDigest, imagesIn, mark, openPdf, raw, redactBytes, says, stream, textOf, type Objects } from "./test-files";
import { OPS } from "pdfjs-dist/legacy/build/pdf.mjs";

const SECRET = "482-11-9034";
const PAGE = "/Type /Page /Parent 2 0 R /MediaBox [0 0 612 792]";

/** Two pages: the secret on the first, an ordinary sentence on the second. */
async function letter(change: (doc: PDFDocument) => Promise<void> | void = () => {}) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  doc.addPage().drawText(`Account ${SECRET}`, { x: 50, y: 700, size: 14, font });
  doc.addPage().drawText("Nothing to hide here", { x: 50, y: 700, size: 14, font });
  await change(doc);
  return doc.save();
}

describe("a page with a box", () => {
  it("leaves nothing of its words in the file, and the other page keeps its text", async () => {
    const before = await letter();
    expect(await holds(before, SECRET)).toBe(true);
    const result = await redactBytes(before, [mark(1)]);
    expect(await holds(result.bytes, SECRET)).toBe(false);
    expect(await textOf(result.bytes, 1)).toBe("");
    expect(await textOf(result.bytes, 2)).toBe("Nothing to hide here");
    expect(result).toMatchObject({ pictured: [1], covered: [1], forced: [], found: [], inName: [], blind: 0, fileName: "contract-redacted.pdf" });
  });

  it("takes the whole document with it when asked to", async () => {
    const result = await redactBytes(await letter(), [mark(1)], { isEveryPage: true });
    expect(result.pictured).toEqual([1, 2]);
    expect(await textOf(result.bytes, 2)).toBe("");
    expect(await holds(result.bytes, "Nothing to hide")).toBe(false);
  });

  it("says where the same word is still in sight, also in the file name", async () => {
    const before = await letter((doc) => void doc.getPage(1).drawText("Ref 482-11-9034", { x: 50, y: 600, size: 12 }));
    const result = await redactBytes(before, [mark(1)], { name: "id 482-11-9034.pdf" });
    expect(result.found).toEqual([{ term: SECRET, pages: [2] }]);
    expect(result.inName).toEqual([SECRET]);
  });

  it("says so when the word is left elsewhere on the same page", async () => {
    const before = await letter((doc) => void doc.getPage(0).drawText(`Again ${SECRET}`, { x: 50, y: 200, size: 14 }));
    const result = await redactBytes(before, [mark(1, { y: 0, h: 0.3 })]);
    expect(result.found).toEqual([{ term: SECRET, pages: [1] }]);
  });

  it("looks elsewhere for what a covered form field showed", async () => {
    const before = await letter((doc) => {
      const field = doc.getForm().createTextField("id");
      field.setText("ZQ-55881");
      field.addToPage(doc.getPage(0), { x: 50, y: 300, width: 200, height: 24 });
      doc.getPage(1).drawText("Ref ZQ-55881", { x: 50, y: 300, size: 12 });
    });
    const result = await redactBytes(before, [mark(1, { y: 0.57, h: 0.06, x: 0.05, w: 0.4 })]);
    expect(result).toMatchObject({ found: [{ term: "ZQ-55881", pages: [2] }], blind: 0 });
    expect(await holds(result.bytes, "account")).toBe(false);
  });

  it("counts the boxes with no words to read under them", async () => {
    const result = await redactBytes(await letter(), [mark(1, { y: 0.7, h: 0.1 })]);
    expect(result.blind).toBe(1);
  });
});

/** Page 1 draws an image and a form holding the secret. Every page shares one Resources on the Pages node. */
function shared(second: string, extra: Objects = []): Uint8Array {
  return raw([
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 /Resources 7 0 R >>",
    `<< ${PAGE} /Contents 5 0 R >>`,
    `<< ${PAGE} /Contents 6 0 R >>`,
    stream("q 200 0 0 100 50 400 cm /Scan Do Q /Stamp Do"),
    stream(second),
    "<< /Font << /F1 8 0 R >> /XObject << /Scan 9 0 R /Stamp 10 0 R /Logo 12 0 R >> >>",
    FONT,
    stream("SECRETPIXELS", "/Type /XObject /Subtype /Image /Width 4 /Height 3 /ColorSpace /DeviceGray /BitsPerComponent 8"),
    stream("/Inner Do", "/Type /XObject /Subtype /Form /BBox [0 0 612 792] /Resources << /XObject << /Inner 11 0 R >> >>"),
    stream(says(SECRET), "/Type /XObject /Subtype /Form /BBox [0 0 612 792] /Resources 7 0 R"),
    stream("AAAABBBBCCCC", "/Type /XObject /Subtype /Image /Width 4 /Height 3 /ColorSpace /DeviceGray /BitsPerComponent 8"),
    ...extra,
  ]);
}

describe("resources shared by every page", () => {
  it("lose the image and the forms only the covered page draws", async () => {
    const before = shared(`${says("Public page")} q 80 0 0 40 50 50 cm /Logo Do Q`);
    const scan = imageDigest(Buffer.from("SECRETPIXELS"));
    expect(await holds(before, SECRET)).toBe(true);
    expect(await imagesIn(before)).toContain(scan);
    const result = await redactBytes(before, [mark(1)]);
    expect(result.pictured).toEqual([1]);
    expect(await holds(result.bytes, SECRET)).toBe(false);
    expect(await holds(result.bytes, "SECRETPIXELS")).toBe(false);
    expect(await imagesIn(result.bytes)).not.toContain(scan);
    // The logo this page does draw is still there, with its text.
    expect(await imagesIn(result.bytes)).toContain(imageDigest(Buffer.from("AAAABBBBCCCC")));
    expect(await textOf(result.bytes, 2)).toBe("Public page");
  });

  it("keep what a form without its own resources asks the page for", async () => {
    const before = raw([
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>",
      `<< ${PAGE} /Contents 5 0 R /Resources << /Font << /F1 7 0 R >> >> >>`,
      `<< ${PAGE} /Contents 6 0 R /Resources << /Font << /F1 7 0 R >> /XObject << /Old 8 0 R >> >> >>`,
      stream(says(SECRET)),
      stream("/Old Do"),
      FONT,
      stream(says("Words in an old form"), "/Type /XObject /Subtype /Form /BBox [0 0 612 792]"),
    ]);
    const result = await redactBytes(before, [mark(1)]);
    expect(result.forced).toEqual([]);
    expect(await textOf(result.bytes, 2)).toBe("Words in an old form");
  });
});

describe("a picture both pages use", () => {
  const image = (width: number) => stream("TALLSECRETSCAN".padEnd(width * 3, "."), `/Type /XObject /Subtype /Image /Width ${width} /Height 3 /ColorSpace /DeviceGray /BitsPerComponent 8`);
  const two = (first: string, second: string, box = "") => raw([
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>",
    `<< ${PAGE} /Contents 5 0 R /Resources << /XObject << /Im 7 0 R >> >> >>`,
    `<< ${PAGE} ${box} /Contents 6 0 R /Resources << /XObject << /Im 7 0 R >> /Font << /F1 8 0 R >> >> >>`,
    stream(first),
    stream(second),
    image(5),
    FONT,
  ]);

  it("does not travel with a kept page that shows only part of it", async () => {
    // One tall scan, cut over two pages: each places it so that only its own half shows.
    const before = two("q 612 0 0 1584 0 -792 cm /Im Do Q", "q 612 0 0 1584 0 0 cm /Im Do Q");
    const result = await redactBytes(before, [mark(1)]);
    expect(result.forced).toEqual([{ page: 2, why: "hidden" }]);
    expect(await holds(result.bytes, "TALLSECRET")).toBe(false);
  });

  it("does not travel when a clip hides part of it", async () => {
    const before = two("q 612 0 0 792 0 0 cm /Im Do Q", "q 0 0 612 300 re W n 612 0 0 792 0 0 cm /Im Do Q");
    expect((await redactBytes(before, [mark(1)])).forced).toEqual([{ page: 2, why: "hidden" }]);
  });

  it("stays on a page that shows all of it, like a logo, and the page keeps its text", async () => {
    const before = two("q 90 0 0 40 50 720 cm /Im Do Q", `q 0 0 612 792 re W* n q 90 0 0 40 50 720 cm /Im Do Q Q ${says("Second page")}`);
    const result = await redactBytes(before, [mark(1)]);
    expect(result.forced).toEqual([]);
    expect(await textOf(result.bytes, 2)).toBe("Second page");
  });

  it("splits a double scan into no more than what each half shows", async () => {
    const half = "/CropBox [0 0 306 792]";
    const before = raw([
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>",
      `<< ${PAGE} /CropBox [306 0 612 792] /Contents 5 0 R /Resources 6 0 R >>`,
      `<< ${PAGE} ${half} /Contents 5 0 R /Resources 6 0 R >>`,
      stream(`BT /F1 14 Tf 350 700 Td (${SECRET}) Tj ET`),
      "<< /Font << /F1 7 0 R >> >>",
      FONT,
    ]);
    const result = await redactBytes(before, [mark(1)]);
    expect(result.forced).toEqual([{ page: 2, why: "hidden" }]);
    expect(await holds(result.bytes, SECRET)).toBe(false);
  });
});

describe("what points at a covered page or repeats its words", () => {
  const everything = () => raw([
    `<< /Type /Catalog /Pages 2 0 R /Outlines 7 0 R /Names << /Dests << /Names [(secret-482-11-9034) [3 0 R /Fit]] >> /EmbeddedFiles << /Names [(a.txt) 9 0 R] >> /JavaScript << /Names [(j) 11 0 R] >> >> /Threads [12 0 R] /StructTreeRoot 14 0 R /MarkInfo << /Marked true >> /Metadata 16 0 R /AcroForm << /Fields [17 0 R] >> /OpenAction 11 0 R >>`,
    "<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>",
    `<< ${PAGE} /Contents 5 0 R /Resources << /Font << /F1 18 0 R >> >> /Annots [17 0 R] /Thumb 19 0 R /B [13 0 R] /StructParents 0 >>`,
    `<< ${PAGE} /Contents 6 0 R /Resources << /Font << /F1 18 0 R >> >> /Annots [20 0 R] /PieceInfo << /App << /Private (${SECRET}) /LastModified (D:20260101) >> >> /Metadata 16 0 R /StructParents 1 >>`,
    stream(says(SECRET)),
    stream(says("Public page")),
    "<< /Type /Outlines /First 8 0 R /Last 8 0 R /Count 1 >>",
    `<< /Title (${SECRET}) /Parent 7 0 R /Dest [3 0 R /Fit] >>`,
    "<< /Type /Filespec /F (a.txt) /EF << /F 10 0 R >> >>",
    stream(`attached ${SECRET}`, "/Type /EmbeddedFile"),
    `<< /Type /Action /S /JavaScript /JS (app.alert\\('${SECRET}'\\)) >>`,
    "<< /F 13 0 R /I << /Title (482-11-9034) >> >>",
    "<< /T 12 0 R /N 13 0 R /V 13 0 R /P 3 0 R /R [0 0 100 100] >>",
    "<< /Type /StructTreeRoot /K 15 0 R >>",
    `<< /Type /StructElem /S /P /P 14 0 R /Pg 3 0 R /K 0 /ActualText (${SECRET}) /Alt (${SECRET}) >>`,
    stream(`<x:xmpmeta><dc:title>${SECRET}</dc:title></x:xmpmeta>`, "/Type /Metadata /Subtype /XML"),
    `<< /Type /Annot /Subtype /Widget /FT /Tx /T (id) /V (${SECRET}) /Rect [50 600 250 620] /P 3 0 R >>`,
    FONT,
    stream(`thumb ${SECRET}`, "/Width 1 /Height 1 /ColorSpace /DeviceGray /BitsPerComponent 8"),
    "<< /Type /Annot /Subtype /Link /Rect [50 690 200 710] /Dest [3 0 R /Fit] >>",
  ], `/Info << /Title (${SECRET}) /Author (${SECRET}) /Subject (${SECRET}) >>`);

  it("is not carried over", async () => {
    const before = everything();
    expect(await holds(before, SECRET)).toBe(true);
    const result = await redactBytes(before, [mark(1)]);
    expect(await holds(result.bytes, SECRET)).toBe(false);
    expect(result.forced).toEqual([]);
    expect(await textOf(result.bytes, 2)).toBe("Public page");
    const doc = await PDFDocument.load(result.bytes, { updateMetadata: false });
    expect(doc.catalog.keys().map((key) => key.decodeText()).sort()).toEqual(["Pages", "Type"]);
    expect(doc.context.trailerInfo.Info).toBeUndefined();
  });
});

describe("older versions inside a file", () => {
  /** The secret was "removed" by an editor that only appends. */
  function updated(): Uint8Array {
    const first = Buffer.from(raw([
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      `<< ${PAGE} /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>`,
      stream(says(SECRET)),
      FONT,
      `<< /Note (unused ${SECRET}) >>`,
    ]));
    const before = Number(first.toString("latin1").match(/startxref\n(\d+)/)![1]);
    const content = says("All gone");
    const object = `4 0 obj\n<< /Length ${content.length} >>\nstream\n${content}\nendstream\nendobj\n`;
    const table = `xref\n4 1\n${String(first.length).padStart(10, "0")} 00000 n \ntrailer\n<< /Size 7 /Root 1 0 R /Prev ${before} >>\nstartxref\n${first.length + object.length}\n%%EOF\n`;
    return new Uint8Array(Buffer.concat([first, Buffer.from(object + table)]));
  }

  it("do not come along, nor do objects nothing points at", async () => {
    const before = updated();
    expect(Buffer.from(before).includes(SECRET)).toBe(true);
    for (const marks of [[mark(1)], []]) {
      const result = await redactBytes(before, marks);
      expect(await holds(result.bytes, SECRET)).toBe(false);
    }
  });

  it("do not come along from a file with two tables", async () => {
    const plain = Buffer.from(updated()).toString("latin1");
    // A second table as a stream, the hybrid way: it lists the unused object 6.
    const at = plain.lastIndexOf("xref\n4 1");
    const entry = Buffer.from([1, 0, 0, 0, plain.indexOf("6 0 obj") & 255, 0]);
    entry.writeUInt32BE(plain.indexOf("6 0 obj"), 1);
    const hybrid = `7 0 obj\n<< /Type /XRef /Size 8 /W [1 4 1] /Index [6 1] /Root 1 0 R /Length 6 >>\nstream\n${entry.toString("latin1")}\nendstream\nendobj\n`;
    const rest = plain.slice(at).replace("/Root 1 0 R", `/Root 1 0 R /XRefStm ${at}`).replace(/startxref\n\d+/, `startxref\n${at + hybrid.length}`);
    const file = new Uint8Array(Buffer.from(plain.slice(0, at) + hybrid + rest, "latin1"));
    const result = await redactBytes(file, [mark(1)]);
    expect(await holds(result.bytes, SECRET)).toBe(false);
  });
});

describe("a kept page", () => {
  it("keeps its web and mail links, written anew, and loses one that holds a covered word", async () => {
    const before = await letter((doc) => {
      const link = (uri: string, y: number) => doc.getPage(1).node.addAnnot(doc.context.register(doc.context.obj({ Type: "Annot", Subtype: "Link", Rect: [50, y, 200, y + 20], A: { S: "URI", URI: PDFString.of(uri) } })));
      link("https://example.com/terms", 500);
      link("mailto:help@example.com", 470);
      link(`https://example.com/?ref=${SECRET}`, 440);
      link("file:///etc/hosts", 410);
    });
    const result = await redactBytes(before, [mark(1)]);
    expect(result.forced).toEqual([]);
    const page = await (await openPdf(result.bytes.slice())).getPage(2);
    expect((await page.getAnnotations()).map(({ url }) => url)).toEqual(["https://example.com/terms", "mailto:help@example.com"]);
    expect(await holds(result.bytes, SECRET)).toBe(false);
  });

  it.each(["Widget", "FreeText", "Popup", "Square", "Stamp"])("becomes a picture when it has a %s on it", async (subtype) => {
    const before = await letter((doc) => doc.getPage(1).node.addAnnot(doc.context.register(doc.context.obj({ Type: "Annot", Subtype: subtype, Rect: [50, 50, 200, 80], Contents: PDFString.of(SECRET) }))));
    const result = await redactBytes(before, [mark(1)]);
    expect(result.forced).toEqual([{ page: 2, why: "annotations" }]);
    expect(await holds(result.bytes, SECRET)).toBe(false);
  });

  it("stays text when the only field on it cannot be seen, as with a certificate signature", async () => {
    const before = await letter((doc) => {
      const add = (entries: Record<string, unknown>) => doc.getPage(1).node.addAnnot(doc.context.register(doc.context.obj({ Type: "Annot", Subtype: "Widget", ...entries } as never)));
      add({ Rect: [0, 0, 0, 0], V: PDFString.of(SECRET) });
      add({ Rect: [50, 50, 200, 80], F: 2, V: PDFString.of(SECRET) });
    });
    const result = await redactBytes(before, [mark(1)]);
    expect(result.forced).toEqual([]);
    expect(await textOf(result.bytes, 2)).toBe("Nothing to hide here");
    expect(await holds(result.bytes, SECRET)).toBe(false);
  });

  it("brings its drawings without the extras hung on them", async () => {
    const before = raw([
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>",
      `<< ${PAGE} /Contents 5 0 R /Resources << /Font << /F1 7 0 R >> >> >>`,
      `<< ${PAGE} /Contents 6 0 R /Resources << /XObject << /Im 8 0 R >> >> >>`,
      stream(says(SECRET)),
      stream("q 90 0 0 40 50 720 cm /Im Do Q"),
      FONT,
      stream("LOGO".padEnd(15, "."), "/Type /XObject /Subtype /Image /Width 5 /Height 3 /ColorSpace /DeviceGray /BitsPerComponent 8 /Metadata 9 0 R"),
      stream(`<x:xmpmeta>${SECRET}</x:xmpmeta>`, "/Type /Metadata /Subtype /XML"),
    ]);
    const result = await redactBytes(before, [mark(1)]);
    expect(result.forced).toEqual([]);
    expect(await holds(result.bytes, "LOGO")).toBe(true);
    expect(await holds(result.bytes, SECRET)).toBe(false);
  });

  it("becomes a picture when its hidden words for screen readers repeat a covered one", async () => {
    const before = await letter((doc) => {
      const spoken = PDFHexString.fromText(`Account ${SECRET}`).toString();
      doc.getPage(1).node.addContentStream(doc.context.register(doc.context.flateStream(`/Span << /ActualText ${spoken} >> BDC EMC`)));
    });
    const result = await redactBytes(before, [mark(1)]);
    expect(result.forced).toEqual([{ page: 2, why: "hidden" }]);
    expect(await holds(result.bytes, SECRET)).toBe(false);
  });

  it("becomes a picture when it has layers, which would all show without the list of them", async () => {
    const before = await letter((doc) => {
      const layer = doc.context.register(doc.context.obj({ Type: "OCG", Name: PDFString.of("Draft") }));
      doc.getPage(1).node.Resources()!.set(PDFName.of("Properties"), doc.context.obj({ L1: layer }));
      doc.getPage(1).node.addContentStream(doc.context.register(doc.context.flateStream("/OC /L1 BDC EMC")));
    });
    expect((await redactBytes(before, [mark(1)])).forced).toEqual([{ page: 2, why: "layers" }]);
  });
});

describe("the look at the finished file", () => {
  it("refuses a file whose covered page still has its text", async () => {
    const pdf = await openPdf(await letter());
    await expect(checkResult(pdf, [1], 2, OPS)).rejects.toThrow(new CheckFailed("text on page 1"));
    await expect(checkResult(pdf, [], 3, OPS)).rejects.toThrow("a page is missing");
    await expect(checkResult(pdf, [], 2, OPS)).resolves.toBeUndefined();
  });

  it("refuses a file that still has a title", async () => {
    const titled = await letter((doc) => doc.setTitle(SECRET));
    await expect(checkResult(await openPdf(titled), [], 2, OPS)).rejects.toThrow("title or author");
  });
});
