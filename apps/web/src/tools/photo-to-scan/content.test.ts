/** What is on the sheet has to still be there after cleaning. */
import { describe, expect, it } from "vitest";
import { cleaned, lumaOf } from "./clean";
import { random } from "./testing-pictures";
import type { Pixels } from "./warp";

const [WIDTH, HEIGHT] = [1240, 1754];
type Tone = [number, number, number];
type Box = [left: number, top: number, width: number, height: number];
const PAPER: Tone = [232, 228, 220];
const BLOCK: Box = [370, 500, 500, 300];

function sheet(things: [Box, Tone][], light: (x: number, y: number) => Tone = () => [1, 1, 1], noise = 0): Pixels {
  const next = random(5);
  const data = new Uint8ClampedArray(WIDTH * HEIGHT * 4).fill(255);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const thing = things.find(([[left, top, width, height]]) => x >= left && x < left + width && y >= top && y < top + height);
      const [tone, lamp, grain] = [thing?.[1] ?? PAPER, light(x, y), (next() - 0.5) * 2 * noise];
      for (let channel = 0; channel < 3; channel++) data[(y * WIDTH + x) * 4 + channel] = tone[channel] * lamp[channel] + grain;
    }
  }
  return { data, width: WIDTH, height: HEIGHT };
}

const pixel = ({ data }: Pixels, x: number, y: number) => [...data.subarray((y * WIDTH + x) * 4, (y * WIDTH + x) * 4 + 3)];
const luma = (page: Pixels, x: number, y: number) => lumaOf(page.data, (y * WIDTH + x) * 4);
const saturation = ([r, g, b]: number[]) => Math.max(r, g, b) - Math.min(r, g, b);
const MIDDLES: [number, number][] = [[620, 650], [420, 540], [820, 760]];
const BARE: [number, number][] = [[60, 60], [1180, 60], [60, 1690], [1180, 1690], [200, 650], [620, 1200]];

describe("colour on the sheet", () => {
  it.each<[string, Tone]>([["yellow", [245, 232, 130]], ["light blue", [180, 210, 240]], ["pink", [242, 198, 208]], ["sky", [150, 190, 232]]])("keeps a %s box", (_, tone) => {
    const page = cleaned(sheet([[BLOCK, tone]]), "colour");
    for (const [x, y] of MIDDLES) expect(saturation(pixel(page, x, y)), `${x},${y}`).toBeGreaterThan(15);
    for (const [x, y] of BARE) expect(luma(page, x, y), `${x},${y}`).toBeGreaterThan(245);
  });

  it("keeps a line of highlighter", () => {
    const page = cleaned(sheet([[[150, 600, 900, 120], [240, 240, 90]]]), "colour");
    for (const x of [200, 600, 1000]) expect(saturation(pixel(page, x, 660))).toBeGreaterThan(80);
  });

  it("still takes out a shadow that is a little blue", () => {
    const light = (x: number, y: number): Tone => (x + y < 1300 ? [0.8, 0.83, 0.87] : [1, 1, 1]);
    const page = cleaned(sheet([], light), "colour");
    for (const [x, y] of [...BARE, [300, 300], [900, 300]] as [number, number][]) expect(luma(page, x, y), `${x},${y}`).toBeGreaterThan(245);
  });
});

describe("faint pencil", () => {
  const shade = (share: number) => PAPER.map((tone) => tone * share) as Tone;
  const LINE: Box = [200, 600, 700, 6];

  it("shows in colour at 84% of the paper", () => {
    expect(luma(cleaned(sheet([[LINE, shade(0.84)]]), "colour"), 500, 603)).toBeLessThan(232);
  });

  it("is still there in black and white at 78%", () => {
    expect(luma(cleaned(sheet([[LINE, shade(0.78)]]), "bw"), 500, 603)).toBe(0);
  });

  it("does not turn the grain of the paper into dirt", () => {
    const noisy = () => sheet([], () => [0.8, 0.8, 0.8], 4);
    const colour = cleaned(noisy(), "colour");
    for (const [x, y] of BARE) expect(luma(colour, x, y)).toBeGreaterThan(245);
    expect(cleaned(noisy(), "bw").data.every((value) => value === 255)).toBe(true);
  }, 30_000);
});

describe("as it is", () => {
  it("leaves every tone alone", () => {
    const things: [Box, Tone][] = [[BLOCK, [195, 195, 195]]];
    expect(Buffer.from(cleaned(sheet(things), "asis").data.buffer).equals(Buffer.from(sheet(things).data.buffer))).toBe(true);
  });
});
