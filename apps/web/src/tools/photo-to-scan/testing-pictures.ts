/** Photos of a sheet, made up pixel by pixel for the tests. The same seed gives the same noise. */
import type { Grey } from "./edges";
import type { Point, Quad } from "./quad";

export function random(seed = 1) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

export function isInside({ x, y }: Point, quad: Point[]) {
  return quad.every((a, i) => {
    const b = quad[(i + 1) % quad.length];
    return (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) >= 0;
  });
}

type Scene = {
  table: (x: number, y: number) => number;
  sheet?: Quad;
  /** A part of the sheet that is not paper, such as a picture printed to its edge. */
  filled?: { where: (y: number) => boolean; tone: number };
  /** How much light reaches a point, 1 for all of it. */
  light?: (x: number, y: number) => number;
  noise?: number;
};

export const [WIDE, HIGH] = [375, 500];

/** A sheet with lines of print on a table. */
export function picture({ table, sheet, filled, light = () => 1, noise = 3 }: Scene): Grey {
  const next = random(7);
  const data = new Uint8ClampedArray(WIDE * HIGH);
  for (let y = 0; y < HIGH; y++) {
    for (let x = 0; x < WIDE; x++) {
      let tone = table(x, y);
      if (sheet && isInside({ x, y }, sheet)) tone = y % 18 < 4 && x % 90 > 14 && x > sheet[0].x + 45 && x < sheet[1].x - 45 && y > sheet[0].y + 40 && y < sheet[2].y - 60 ? 60 : 232;
      if (filled?.where(y) && sheet && isInside({ x, y }, sheet)) tone = filled.tone;
      data[y * WIDE + x] = tone * light(x, y) + (next() - 0.5) * 2 * noise;
    }
  }
  return { data, width: WIDE, height: HIGH };
}
