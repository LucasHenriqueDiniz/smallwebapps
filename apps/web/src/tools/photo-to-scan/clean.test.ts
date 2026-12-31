import { describe, expect, it } from "vitest";
import { cleaned, lumaOf, oneBit } from "./clean";
import type { Quad } from "./quad";
import { warp, type Pixels } from "./warp";

const [WIDTH, HEIGHT] = [640, 900];
const inside = (x: number, y: number, [left, top, right, bottom]: number[]) => x >= left && x < right && y >= top && y < bottom;

const INK = [80, 80, 560, 92];
const STAMP = [420, 700, 520, 760];
const PHOTO = [90, 330, 390, 580];
/** Somewhere with nothing printed, one by each corner and one beside the photo. */
const BARE = [[30, 30], [610, 30], [30, 870], [610, 870], [480, 450], [320, 200]];

/** A page under a lamp on one side: paper from 215 down to 120, print, a red stamp and a photograph. */
function lit(): Pixels {
  const data = new Uint8ClampedArray(WIDTH * HEIGHT * 4).fill(255);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const lamp = 215 - (95 * (x + y)) / (WIDTH + HEIGHT);
      let [r, g, b] = [1, 0.97, 0.92];
      if (inside(x, y, INK) || (y % 36 < 7 && y > 130 && y < 300 && x > 80 && x < 560 && x % 70 > 12)) [r, g, b] = [0.2, 0.2, 0.22];
      if (inside(x, y, STAMP)) [r, g, b] = [0.82, 0.16, 0.18];
      if (inside(x, y, PHOTO)) r = g = b = 0.25 + (0.55 * (x - PHOTO[0])) / (PHOTO[2] - PHOTO[0]);
      data.set([r * lamp, g * lamp, b * lamp], (y * WIDTH + x) * 4);
    }
  }
  return { data, width: WIDTH, height: HEIGHT };
}

const pixel = ({ data, width }: Pixels, x: number, y: number) => [...data.subarray((y * width + x) * 4, (y * width + x) * 4 + 3)];
const luma = (page: Pixels, x: number, y: number) => lumaOf(page.data, (y * page.width + x) * 4);

describe("cleaning a page", () => {
  const colour = cleaned(lit(), "colour");

  it("makes the paper white from the lit corner to the dark one", () => {
    for (const [x, y] of BARE) expect(luma(colour, x, y), `${x},${y}`).toBeGreaterThan(245);
  });

  it("leaves the print dark", () => {
    for (const x of [90, 300, 550]) expect(luma(colour, x, 86)).toBeLessThan(90);
  });

  it("keeps the colour of a stamp", () => {
    const [r, g, b] = pixel(colour, 470, 730);
    expect(r).toBeGreaterThan(170);
    expect(g).toBeLessThan(90);
    expect(b).toBeLessThan(90);
  });

  it("does not burn out a photograph on the sheet", () => {
    const tones = [110, 180, 240, 300, 370].map((x) => luma(colour, x, 450));
    for (let i = 1; i < tones.length; i++) expect(tones[i]).toBeGreaterThan(tones[i - 1] + 15);
    expect(tones[0]).toBeLessThan(110);
    expect(tones.at(-1)).toBeLessThan(240);
  });

  it("takes the colour out for grey", () => {
    const [r, g, b] = pixel(cleaned(lit(), "grey"), 470, 730);
    expect([g, b]).toEqual([r, r]);
  });

  it("is only black or white for black and white, ink black and paper white", () => {
    const page = cleaned(lit(), "bw");
    expect(new Set(page.data.filter((_, i) => i % 4 === 0))).toEqual(new Set([0, 255]));
    expect(luma(page, 300, 86)).toBe(0);
    for (const [x, y] of BARE) expect(luma(page, x, y)).toBe(255);
  });
});

describe("one bit a pixel", () => {
  it("packs a row to whole bytes, white as one", () => {
    const data = new Uint8ClampedArray(10 * 2 * 4).fill(255);
    data[0] = 0;
    data[(10 + 9) * 4] = 0;
    expect([...oneBit({ data, width: 10, height: 2 })]).toEqual([0b01111111, 0b11000000, 0b11111111, 0b10000000]);
  });
});

describe("laying the sheet flat", () => {
  it("reads each part of the page from the right part of the photo", () => {
    // A photo with one colour in each quarter of a leaning sheet.
    const sheet: Quad = [{ x: 100, y: 50 }, { x: 500, y: 90 }, { x: 540, y: 800 }, { x: 60, y: 760 }];
    const data = new Uint8ClampedArray(WIDTH * HEIGHT * 4).fill(10);
    for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < WIDTH; x++) data.set([x < 300 ? 200 : 40, y < 425 ? 200 : 40, 100, 255], (y * WIDTH + x) * 4);
    const flat = warp({ data, width: WIDTH, height: HEIGHT }, sheet, 100, 150);
    expect(pixel(flat, 10, 10)).toEqual([200, 200, 100]);
    expect(pixel(flat, 90, 10)).toEqual([40, 200, 100]);
    expect(pixel(flat, 90, 140)).toEqual([40, 40, 100]);
    expect(pixel(flat, 10, 140)).toEqual([200, 40, 100]);
  });
});
