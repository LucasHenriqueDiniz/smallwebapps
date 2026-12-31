import { unzlibSync } from "fflate";
import { PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { layoutSheet } from "./sheet";
import { pointsOf, sheetPdf } from "./sheet-pdf";

describe("the sheet as a PDF", () => {
  it("has the paper and every photo in their true measures", async () => {
    const photo = await sharp({ create: { width: 600, height: 600, channels: 3, background: "#c96" } }).jpeg().toBuffer();
    const sheet = layoutSheet("4x6", { width: 50.8, height: 50.8 });
    const pdf = await PDFDocument.load(await sheetPdf(new Uint8Array(photo), sheet));

    expect(pdf.getPageCount()).toBe(1);
    const { width, height } = pdf.getPage(0).getSize();
    expect([width, height].map(Math.round).sort((a, b) => a - b)).toEqual([288, 432]);

    const streams = pdf.context.enumerateIndirectObjects().flatMap(([, object]) => (object instanceof PDFRawStream ? [object] : []));
    const images = streams.filter((stream) => stream.dict.get(PDFName.of("Subtype")) === PDFName.of("Image"));
    expect(images).toHaveLength(1);
    const drawing = streams.filter((stream) => !images.includes(stream)).map((stream) => new TextDecoder().decode(unzlibSync(stream.contents))).join("\n");
    // Two inches are 144 points.
    expect(pointsOf(50.8)).toBeCloseTo(144);
    expect(drawing.match(/^144(\.0+\d*)? 0 0 144(\.0+\d*)? 0 0 cm$/gm)).toHaveLength(sheet.photos.length);
    expect(pdf.catalog.getViewerPreferences()?.getPrintScaling()).toBe("None");
  });
});
