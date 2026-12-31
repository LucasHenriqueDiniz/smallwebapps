/** How much of one side of a would-be sheet lies on a real edge, lighter inside than out, and where that edge is exactly. */
import { crossing, type Grey, type Line } from "./edges";
import type { Point, Quad } from "./quad";

const SAMPLES = 40;
/** How far to each side of the line the two tones are read, in pixels of the small copy. */
const OFFSET = 3;
const STEP_UP = 9;
const SEARCH = 4;

const read = ({ data, width, height }: Grey, x: number, y: number) =>
  x >= 0 && y >= 0 && x <= width - 1 && y <= height - 1 ? data[Math.round(y) * width + Math.round(x)] : null;

/** Points along the side, clear of its ends, and the direction into the sheet. */
function along(a: Point, b: Point) {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  // The corners go clockwise on the screen, so this is inwards.
  const [nx, ny] = [-(b.y - a.y) / length, (b.x - a.x) / length];
  const points = Array.from({ length: SAMPLES }, (_, i) => 0.04 + (0.92 * i) / (SAMPLES - 1)).map((t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }));
  return { points, nx, ny };
}

/** From 0 to 1. Points off the photo are not counted, and a side almost all off it counts for nothing. */
export function support(grey: Grey, a: Point, b: Point): number {
  const { points, nx, ny } = along(a, b);
  let [seen, lighter] = [0, 0];
  for (const { x, y } of points) {
    const inside = read(grey, x + nx * OFFSET, y + ny * OFFSET);
    const outside = read(grey, x - nx * OFFSET, y - ny * OFFSET);
    if (inside === null || outside === null) continue;
    seen++;
    if (inside - outside > STEP_UP) lighter++;
  }
  return seen < SAMPLES / 4 ? 0 : lighter / seen;
}

/** The line through the sharpest change near each point of a side. */
function fitted(grey: Grey, a: Point, b: Point): Line | null {
  const { points, nx, ny } = along(a, b);
  const found = points.flatMap(({ x, y }) => {
    let best: (Point & { rise: number }) | null = null;
    for (let d = -SEARCH; d <= SEARCH; d++) {
      const [px, py] = [x + nx * d, y + ny * d];
      const [inside, outside] = [read(grey, px + nx, py + ny), read(grey, px - nx, py - ny)];
      if (inside !== null && outside !== null && inside - outside > (best?.rise ?? STEP_UP / 3)) best = { x: px, y: py, rise: inside - outside };
    }
    return best ? [best] : [];
  });
  if (found.length < SAMPLES / 4) return null;
  const mean = found.reduce((sum, p) => ({ x: sum.x + p.x / found.length, y: sum.y + p.y / found.length }), { x: 0, y: 0 });
  const [xx, yy, xy] = found.reduce(([sxx, syy, sxy], p) => [sxx + (p.x - mean.x) ** 2, syy + (p.y - mean.y) ** 2, sxy + (p.x - mean.x) * (p.y - mean.y)], [0, 0, 0]);
  const theta = Math.atan2(2 * xy, xx - yy) / 2 + Math.PI / 2;
  return { theta, rho: mean.x * Math.cos(theta) + mean.y * Math.sin(theta) };
}

/** The same quad with each side moved onto the edge beside it. */
export function refined(grey: Grey, quad: Quad): Quad {
  const sides = quad.map((a, i) => fitted(grey, a, quad[(i + 1) % 4]));
  return quad.map((corner, i) => {
    const [before, after] = [sides[(i + 3) % 4], sides[i]];
    const better = before && after && crossing(before, after);
    return better && Math.hypot(better.x - corner.x, better.y - corner.y) <= 2 * SEARCH ? better : corner;
  }) as Quad;
}
