import { degrees, PDFDocument, StandardFonts } from "pdf-lib";
import { describe, expect, it, vi } from "vitest";
import { openPdf } from "@/lib/open-pdf";
import { placeWord } from "./text-layer";

vi.mock("pdfjs-dist", async () => {
  // @ts-expect-error The package has no types for its worker.
  await import("pdfjs-dist/legacy/build/pdf.worker.mjs");
  return import("pdfjs-dist/legacy/build/pdf.mjs");
});

/**
 * Every page below shows the same 612 x 792 area. On it, a word 20 points tall
 * starts 98 points from the left, with its bottom edge 166 points from the top.
 */
const SCALE = 2;
const WORD = { x0: 98 * SCALE, y0: 146 * SCALE, y1: 166 * SCALE };

type Box = [x: number, y: number, width: number, height: number];

interface PageSetup {
  media: Box;
  crop?: Box;
  rotate?: number;
}

async function blankPage({ media, crop, rotate = 0 }: PageSetup) {
  const doc = await PDFDocument.create();
  const page = doc.addPage();
  page.setMediaBox(...media);
  if (crop) page.setCropBox(...crop);
  page.setRotation(degrees(rotate));
  return { doc, page };
}

const firstPage = async (doc: PDFDocument) => (await openPdf(await doc.save())).getPage(1);

describe("placeWord", () => {
  it.each<[string, PageSetup, { x: number; y: number; rotation: number }]>([
    ["at the origin", { media: [0, 0, 612, 792] }, { x: 98, y: 626, rotation: 0 }],
    ["that starts elsewhere", { media: [100, 200, 612, 792] }, { x: 198, y: 826, rotation: 0 }],
    [
      "cropped out of a larger one",
      { media: [0, 0, 812, 1092], crop: [100, 150, 612, 792] },
      { x: 198, y: 776, rotation: 0 },
    ],
    ["turned 90 degrees", { media: [0, 0, 792, 612], rotate: 90 }, { x: 166, y: 98, rotation: 90 }],
    ["turned 180 degrees", { media: [0, 0, 612, 792], rotate: 180 }, { x: 514, y: 166, rotation: 180 }],
    ["turned 270 degrees", { media: [0, 0, 792, 612], rotate: 270 }, { x: 626, y: 514, rotation: 270 }],
    [
      "cropped and turned",
      { media: [0, 0, 992, 812], crop: [100, 150, 792, 612], rotate: 90 },
      { x: 266, y: 248, rotation: 90 },
    ],
  ])("lands on the word of a page %s", async (_page, setup, expected) => {
    const { doc, page } = await blankPage(setup);
    const { x, y, size, rotation } = placeWord(WORD, (await firstPage(doc)).getViewport({ scale: SCALE }));
    expect(x).toBeCloseTo(expected.x);
    expect(y).toBeCloseTo(expected.y);
    expect(size).toBeCloseTo(20);
    expect((rotation + 360) % 360).toBeCloseTo(expected.rotation);

    // Draw it, then read it back the way a reader's text selection does.
    page.drawText("quick", {
      x,
      y,
      size,
      rotate: degrees(rotation),
      font: await doc.embedFont(StandardFonts.Helvetica),
    });
    const drawn = await firstPage(doc);
    const [item] = (await drawn.getTextContent()).items;
    const [a, b, , , left, bottom] = "transform" in item ? item.transform : [];
    const viewport = drawn.getViewport({ scale: SCALE });
    const [startX, startY] = viewport.convertToViewportPoint(left, bottom);
    const [nextX, nextY] = viewport.convertToViewportPoint(left + a, bottom + b);
    expect([startX, startY]).toEqual([expect.closeTo(WORD.x0), expect.closeTo(WORD.y1)]);
    expect(nextX).toBeGreaterThan(startX);
    expect(nextY).toBeCloseTo(startY);
  });
});
