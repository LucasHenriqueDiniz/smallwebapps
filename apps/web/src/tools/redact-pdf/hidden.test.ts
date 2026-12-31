/** A page without a box may carry only what it shows. Each case is a file in which it used to carry more. */
import { describe, expect, it } from "vitest";
import { FONT, holds, imageDigest, imagesIn, mark, raw, readsAnywhere, redactBytes, says, stream, textOf, type Objects } from "./test-files";

const SECRET = "482-11-9034";
const PIXELS = "SECRETPIXELS";

type Page = { content: string; box?: string; resources?: string };

/** Objects 3 to 7 are what every case may name: a font, two images that are the same, and two spare. `extra` starts at 8. */
function file(pages: Page[], extra: Objects = []): Uint8Array {
  const image = stream(PIXELS, "/Type /XObject /Subtype /Image /Width 4 /Height 3 /ColorSpace /DeviceGray /BitsPerComponent 8");
  const spare = stream("", "");
  const first = 8 + extra.length;
  const resources = "<< /Font << /F1 3 0 R >> /XObject << /Im 4 0 R /Twin 5 0 R >> >>";
  return raw([
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${pages.map((_, i) => `${first + i * 2} 0 R`).join(" ")}] /Count ${pages.length} >>`,
    FONT, image, image, spare, spare,
    ...extra,
    ...pages.flatMap(({ content, box = "/MediaBox [0 0 612 792]", resources: own = resources }, i) => [
      `<< /Type /Page /Parent 2 0 R ${box} /Resources ${own} /Contents ${first + i * 2 + 1} 0 R >>`,
      stream(content),
    ]),
  ]);
}

const at = (x: number, text: string, y = 700) => `BT /F1 14 Tf ${x} ${y} Td (${text}) Tj ET`;
const first: Page = { content: says(SECRET) };

async function hidden(bytes: Uint8Array) {
  expect(await holds(bytes, SECRET) || await holds(bytes, PIXELS)).toBe(true);
  const result = await redactBytes(bytes, [mark(1)]);
  expect(result.forced).toEqual([{ page: 2, why: "hidden" }]);
  expect(await holds(result.bytes, SECRET)).toBe(false);
  expect(await readsAnywhere(result.bytes)).not.toContain(SECRET);
  expect(await holds(result.bytes, PIXELS)).toBe(false);
  expect(await imagesIn(result.bytes)).not.toContain(imageDigest(Buffer.from(PIXELS)));
}

describe("a page cut in two", () => {
  const both = `${at(50, SECRET)} ${at(450, "Right half")}`;

  it("by the size of each half, over the same instructions", async () => {
    await hidden(file([{ content: both, box: "/MediaBox [0 0 306 792]" }, { content: both, box: "/MediaBox [306 0 612 792]" }]));
  });

  it("by a crop, with one more save and restore on one of them", async () => {
    const box = (crop: string) => `/MediaBox [0 0 612 792] /CropBox [${crop}]`;
    await hidden(file([{ content: both, box: box("0 0 306 792") }, { content: `q ${both} Q`, box: box("306 0 612 792") }]));
  });

  it("by moving the same instructions sideways", async () => {
    await hidden(file([{ content: both }, { content: `q 1 0 0 1 -400 0 cm ${both} Q` }]));
  });

  it("by a clip, with nothing outside the page", async () => {
    await hidden(file([first, { content: `q 306 0 306 792 re W n ${both} Q` }]));
  });

  it("when the words are curves: a shape left wholly beyond the edge", async () => {
    const curves = `${at(50, "Shown")} 10 10 20 20 re 700 100 m 720 100 l 720 120 l f`;
    expect((await redactBytes(file([first, { content: curves }]), [mark(1)])).forced).toEqual([{ page: 2, why: "hidden" }]);
  });
});

describe("words hidden in words for screen readers", () => {
  const spoken = `/Span << /ActualText (${SECRET}) >> BDC 10 10 5 5 re f EMC`;
  const form = (content: string) => stream(content, "/Type /XObject /Subtype /Form /BBox [0 0 612 792]");

  it("inside a form the page draws", async () => {
    await hidden(file([first, { content: "/Fm Do", resources: "<< /XObject << /Fm 8 0 R >> >>" }], [form(spoken)]));
  });

  it("inside a glyph of a drawn font", async () => {
    const font = "<< /Type /Font /Subtype /Type3 /FontBBox [0 0 1000 1000] /FontMatrix [0.001 0 0 0.001 0 0] /FirstChar 97 /LastChar 97 /Widths [1000] /Encoding << /Differences [97 /sq] >> /CharProcs << /sq 9 0 R >> >>";
    await hidden(file([first, { content: "BT /T3 20 Tf 50 700 Td (a) Tj ET", resources: "<< /Font << /T3 8 0 R >> >>" }], [font, stream(`1000 0 d0 ${spoken}`)]));
  });
});

describe("a picture that does not show whole", () => {
  it("stored twice, and cut by the edge of the page", async () => {
    await hidden(file([{ content: `${says(SECRET)} q 90 0 0 90 50 100 cm /Im Do Q` }, { content: "q 612 0 0 1584 0 -792 cm /Twin Do Q" }]));
  });

  it("under a clip that is not a rectangle", async () => {
    await hidden(file([first, { content: "q 100 100 m 300 100 l 100 300 l h W n 200 0 0 200 100 100 cm /Im Do Q" }]));
  });

  it("written inside the instructions", async () => {
    await hidden(file([first, { content: `q 100 0 0 100 560 100 cm BI /W 4 /H 3 /CS /G /BPC 8 ID ${PIXELS} EI Q` }]));
  });

  it("under a black box somebody drew before", async () => {
    await hidden(file([first, { content: "q 200 0 0 100 50 100 cm /Im Do Q 0 g 60 110 50 50 re f" }]));
  });

  it("only named, never drawn, does not come along", async () => {
    const result = await redactBytes(file([first, { content: `% /Im Do\n(/Twin) pop ${at(50, "Public")}` }]), [mark(1)]);
    expect(await imagesIn(result.bytes)).not.toContain(imageDigest(Buffer.from(PIXELS)));
    expect(await holds(result.bytes, PIXELS)).toBe(false);
  });
});

describe("text that does not show", () => {
  it("under a black box somebody drew before", async () => {
    await hidden(file([first, { content: `${says(SECRET)} 0 g 40 690 200 30 re f` }]));
  });

  it("that pdf.js passes over, having no font named for it", async () => {
    await hidden(file([first, { content: `BT 50 600 Td (${SECRET}) Tj ET ${at(50, "Shown")}` }]));
  });

  it("set not to be painted, with no picture behind it", async () => {
    await hidden(file([first, { content: `3 Tr ${says(SECRET)}` }]));
  });
});

describe("an ordinary page keeps its text", () => {
  it.each<[string, string]>([
    ["inside a clip the size of the page", `q 0 0 612 792 re W* n ${at(50, "Public")} Q`],
    ["on a background painted first, with an underline and a highlight after", `0.9 g 40 690 300 30 re f 0 g ${at(50, "Public")} 50 697 60 0.7 re f 50 704 60 0.6 re f`],
    ["with a picture shown whole and a frame around the page", `-5 -5 622 802 re S q 90 0 0 40 50 100 cm /Im Do Q ${at(50, "Public")}`],
    ["turned a quarter, close to the edges", "BT /F1 14 Tf 0 1 -1 0 20 5 Tm (Public) Tj ET"],
    ["as a scan with its unpainted words over the picture", `q 612 0 0 792 0 0 cm /Im Do Q BT 3 Tr /F1 14 Tf 50 700 Td (Public) Tj ET`],
    ["with spacing, lines and kerning", "BT /F1 12 Tf 14 TL 2 Tc 3 Tw 90 Tz 50 700 Td [(Pub) -20 (lic)] TJ T* () Tj ET"],
  ])("%s", async (_, content) => {
    const result = await redactBytes(file([first, { content }]), [mark(1)]);
    expect(result.forced).toEqual([]);
    expect((await textOf(result.bytes, 2)).replace(/\s/g, "")).toBe("Public");
  });
});
