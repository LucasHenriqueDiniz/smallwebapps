import { describe, expect, test } from "vitest";
import { dropPaper, inkBounds, type Color, type Pixels } from "./ink";

const BLUE: Color = [20, 60, 170];
const [WIDTH, HEIGHT] = [200, 100];

function photo(lightAt: (x: number, y: number) => number): Pixels {
  const data = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) data.set([lightAt(x, y), lightAt(x, y), lightAt(x, y), 255], (y * WIDTH + x) * 4);
  }
  return { data, width: WIDTH, height: HEIGHT };
}
const solidAt = ({ data }: Pixels, x: number, y: number) => data[(y * WIDTH + x) * 4 + 3];
const isStroke = (x: number, y: number) => x >= 40 && x < 160 && y >= 48 && y < 52;

describe("dropPaper", () => {
  test("keeps the stroke in the chosen ink and lets the paper go", () => {
    const pixels = photo((x, y) => (isStroke(x, y) ? 40 : 230));
    const share = dropPaper(pixels, BLUE);
    expect(solidAt(pixels, 100, 50)).toBe(255);
    expect(solidAt(pixels, 100, 20)).toBe(0);
    expect([...pixels.data.slice((50 * WIDTH + 100) * 4, (50 * WIDTH + 100) * 4 + 3)]).toEqual([...BLUE]);
    expect(share).toBeCloseTo((120 * 4) / (WIDTH * HEIGHT), 3);
  });

  test("does not take a shadow across the paper for ink", () => {
    const pixels = photo((x, y) => (240 - x * 0.7) * (isStroke(x, y) ? 0.3 : 1));
    dropPaper(pixels, BLUE);
    expect(solidAt(pixels, 190, 10)).toBe(0);
    expect(solidAt(pixels, 150, 50)).toBeGreaterThan(200);
    expect(inkBounds(pixels)).toEqual({ x: 40, y: 48, w: 120, h: 4 });
  });

  test("finds nothing on blank paper", () => {
    const pixels = photo((x) => 200 + (x % 7));
    expect(dropPaper(pixels, BLUE)).toBe(0);
    expect(inkBounds(pixels)).toBeNull();
  });
});

describe("inkBounds", () => {
  test("goes around the ink and leaves out a speck of dust", () => {
    const pixels: Pixels = { data: new Uint8ClampedArray(WIDTH * HEIGHT * 4), width: WIDTH, height: HEIGHT };
    const paint = (x: number, y: number) => { pixels.data[(y * WIDTH + x) * 4 + 3] = 255; };
    for (let x = 30; x < 90; x++) for (let y = 20; y < 45; y++) paint(x, y);
    paint(199, 99);
    expect(inkBounds(pixels)).toEqual({ x: 30, y: 20, w: 60, h: 25 });
  });
});
