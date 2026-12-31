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

/**
 * From 0 to 1. Points off the photo are not counted, and a side almost all off it
 * counts for nothing. With `either`, an edge counts whichever side of it is darker.
 */
export function support(grey: Grey, a: Point, b: Point, either = false): number {
  const { points, nx, ny } = along(a, b);
  let [seen, lighter] = [0, 0];
  for (const { x, y } of points) {
    const inside = read(grey, x + nx * OFFSET, y + ny * OFFSET);
    const outside = read(grey, x - nx * OFFSET, y - ny * OFFSET);
    if (inside === null || outside === null) continue;
    seen++;
    if ((either ? Math.abs(inside - outside) : inside - outside) > STEP_UP) lighter++;
  }
  return seen < SAMPLES / 4 ? 0 : lighter / seen;
}

/** How far past a corner a side is followed, as a share of its length, and how near to it that starts. */
const [PAST, CLEAR] = [0.18, 0.03];
const MOSTLY = 0.8;

/** Whether the edge a side lies on carries on beyond its corner, so that the corner is not where the sheet ends. */
export function goesOn(grey: Grey, from: Point, corner: Point): boolean {
  const beyond = (share: number) => ({ x: corner.x + (corner.x - from.x) * share, y: corner.y + (corner.y - from.y) * share });
  return support(grey, beyond(CLEAR), beyond(CLEAR + PAST), true) >= MOSTLY;
}

/** The line through the sharpest change near each point of a side. */
function fitted(grey: Grey, a: Point, b: Point, either: boolean): Line | null {
  const { points, nx, ny } = along(a, b);
  const found = points.flatMap(({ x, y }) => {
    let best: (Point & { rise: number }) | null = null;
    for (let d = -SEARCH; d <= SEARCH; d++) {
      const [px, py] = [x + nx * d, y + ny * d];
      const [inside, outside] = [read(grey, px + nx, py + ny), read(grey, px - nx, py - ny)];
      if (inside === null || outside === null) continue;
      const rise = either ? Math.abs(inside - outside) : inside - outside;
      if (rise > (best?.rise ?? STEP_UP / 3)) best = { x: px, y: py, rise };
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
export function refined(grey: Grey, quad: Quad, either = false): Quad {
  const sides = quad.map((a, i) => fitted(grey, a, quad[(i + 1) % 4], either));
  return quad.map((corner, i) => {
    const [before, after] = [sides[(i + 3) % 4], sides[i]];
    const better = before && after && crossing(before, after);
    return better && Math.hypot(better.x - corner.x, better.y - corner.y) <= 2 * SEARCH ? better : corner;
  }) as Quad;
}
