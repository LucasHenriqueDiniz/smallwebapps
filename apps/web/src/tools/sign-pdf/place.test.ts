import { PDFDocument, degrees } from "pdf-lib";
import { describe, expect, it, test, vi } from "vitest";
import { openPdf } from "@/lib/open-pdf";
import { drawingOn, fitted, onAnother } from "./place";
import { writeSigned } from "./write-signed";

vi.mock("pdfjs-dist", async () => {
  // @ts-expect-error The package has no types for its worker.
  await import("pdfjs-dist/legacy/build/pdf.worker.mjs");
  return import("pdfjs-dist/legacy/build/pdf.mjs");
});

type PageBox = [x: number, y: number, width: number, height: number];
interface PageSetup { media: PageBox; crop?: PageBox; rotate?: number }

async function blankPdf({ media, crop, rotate = 0 }: PageSetup) {
  const doc = await PDFDocument.create();
  const page = doc.addPage();
  page.setMediaBox(...media);
  if (crop) page.setCropBox(...crop);
  page.setRotation(degrees(rotate));
  return doc;
}

/** A tenth from the left of a page that shows as 600 by 800, a fifth wide, its bottom edge three quarters down. */
const PLACE = { x: 0.1, y: 0.7, w: 0.2, h: 0.05 };
const SIZE = { width: 120, height: 40 };

describe("drawingOn", () => {
  it.each<[string, PageSetup, { x: number; y: number; rotation: number }]>([
    ["at the origin", { media: [0, 0, 600, 800] }, { x: 60, y: 200, rotation: 0 }],
    ["that starts elsewhere", { media: [100, 200, 600, 800] }, { x: 160, y: 400, rotation: 0 }],
    ["cropped out of a larger one", { media: [0, 0, 900, 1200], crop: [100, 150, 600, 800] }, { x: 160, y: 350, rotation: 0 }],
    ["turned 90 degrees", { media: [0, 0, 800, 600], rotate: 90 }, { x: 600, y: 60, rotation: 90 }],
    ["turned 180 degrees", { media: [0, 0, 600, 800], rotate: 180 }, { x: 540, y: 600, rotation: 180 }],
    ["turned 270 degrees", { media: [0, 0, 800, 600], rotate: 270 }, { x: 200, y: 540, rotation: -90 }],
  ])("lands where it was put on a page %s", async (_page, setup, { rotation, ...corner }) => {
    const pdf = await openPdf(await (await blankPdf(setup)).save());
    const viewport = (await pdf.getPage(1)).getViewport({ scale: 1 });
    expect([viewport.width, viewport.height]).toEqual([600, 800]);
    const { width, height } = viewport;
    const drawing = drawingOn({ width, height, convertToPdfPoint: (x, y) => viewport.convertToPdfPoint(x, y) }, PLACE);
    for (const [side, value] of Object.entries({ ...corner, ...SIZE })) expect(drawing[side as keyof typeof drawing]).toBeCloseTo(value);
    expect(Math.cos(((drawing.rotation - rotation) * Math.PI) / 180)).toBeCloseTo(1);
  });
});

describe("fitted", () => {
  test("keeps the shape of the stamp on the page", () => {
    const { w, h } = fitted({ x: 0.1, y: 0.1 }, 0.3, 3, 0.75);
    expect((w * 600) / (h * 800)).toBeCloseTo(3);
  });

  test("does not make a long line of text taller than it is", () => {
    const { w, h } = fitted({ x: 0.1, y: 0.1 }, 0.7, 74, 0.7);
    expect((w * 0.7) / h).toBeCloseTo(74);
  });

  test("never hangs out of the page", () => {
    const { x, y, w, h } = fitted({ x: 0.9, y: 0.95 }, 0.5, 0.2, 1.5);
    expect(x + w).toBeLessThanOrEqual(1);
    expect(y + h).toBeLessThanOrEqual(1);
    expect((w * 1.5) / h).toBeCloseTo(0.2);
  });
});

test("onAnother keeps the distance to the bottom on a page turned sideways", () => {
  const [portrait, landscape] = [600 / 800, 800 / 600];
  const place = fitted({ x: 0.6, y: 0.8 }, 0.25, 3, portrait);
  const there = onAnother(place, 3, portrait, landscape);
  // Both pages drawn 600 wide, as they are on the screen.
  expect((1 - there.y - there.h) * (600 / landscape)).toBeCloseTo((1 - place.y - place.h) * (600 / portrait));
  expect((there.w * landscape) / there.h).toBeCloseTo(3);
});

/** One black pixel. */
const PNG = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYGD4DwABBAEAfbLI3wAAAABJRU5ErkJggg=="), (letter) => letter.charCodeAt(0));

test("writeSigned puts one picture in the file and draws it on every page asked for", async () => {
  const doc = await blankPdf({ media: [0, 0, 600, 800] });
  doc.addPage([600, 800]);
  doc.addPage([600, 800]);
  const pdf = await openPdf(await doc.save());
  const placed = [1, 3].map((page) => ({ ...PLACE, id: page, origin: page, page, stamp: 7 }));
  const out = await openPdf(await writeSigned(doc, pdf, placed, async () => PNG));
  const { OPS } = await import("pdfjs-dist");
  const pictures = await Promise.all([1, 2, 3].map(async (page) => (await (await out.getPage(page)).getOperatorList()).fnArray.filter((op) => op === OPS.paintImageXObject).length));
  expect(pictures).toEqual([1, 0, 1]);
});
