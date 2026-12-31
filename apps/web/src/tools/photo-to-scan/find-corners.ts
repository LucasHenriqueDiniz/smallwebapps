/**
 * Looks for the sheet: every pair of lines lying flat against every pair standing
 * up makes a four-sided shape, and the one whose sides are best borne out by the
 * picture, and is large, is taken.
 */
import { blurred, crossing, isFlat, linesOf, withoutPrint, type Grey, type Line } from "./edges";
import { areaOf, insetQuad, isConvex, scaled, type Quad } from "./quad";
import { refined, support } from "./side";

export type Found = { quad: Quad; isSure: boolean };

/** A sheet takes a fair share of a photo taken of it. */
const [LEAST_AREA, MOST_AREA] = [0.12, 0.98];
/** A corner may be a little off the photo and still be worth starting from. */
const BEYOND = 0.15;
/** Below these, the shape is not offered at all; above the other two, nobody needs to be asked. */
const [WEAK_SIDE, SURE_SIDE, SURE_MEAN] = [0.45, 0.62, 0.78];
const FARTHEST_APART = 0.18;

function pairs(lines: Line[], at: (line: Line) => number, apart: number): [Line, Line][] {
  const sorted = [...lines].sort((a, b) => at(a) - at(b));
  return sorted.flatMap((first, i) => sorted.slice(i + 1).filter((second) => at(second) - at(first) > apart).map((second): [Line, Line] => [first, second]));
}

function cornersOf([top, bottom]: [Line, Line], [left, right]: [Line, Line]): Quad | null {
  const corners = [crossing(top, left), crossing(top, right), crossing(bottom, right), crossing(bottom, left)];
  return corners.every((corner) => corner !== null) ? (corners as Quad) : null;
}

function isLikely(quad: Quad, width: number, height: number): boolean {
  const share = areaOf(quad) / (width * height);
  return isConvex(quad) && share > LEAST_AREA && share < MOST_AREA && quad.every(({ x, y }) => x > -BEYOND * width && x < (1 + BEYOND) * width && y > -BEYOND * height && y < (1 + BEYOND) * height);
}

function score(grey: Grey, quad: Quad) {
  const sides = quad.map((a, i) => support(grey, a, quad[(i + 1) % 4]));
  const [least, mean] = [Math.min(...sides), sides.reduce((sum, side) => sum + side / 4, 0)];
  return { least, mean, total: mean ** 4 * Math.sqrt(areaOf(quad) / (grey.width * grey.height)) };
}

function candidates(grey: Grey): Quad[] {
  const { width, height } = grey;
  const lines = linesOf(grey);
  // Where a flat line crosses the middle column, and an upright one the middle row.
  const downAt = ({ theta, rho }: Line) => (rho - (width / 2) * Math.cos(theta)) / Math.sin(theta);
  const acrossAt = ({ theta, rho }: Line) => (rho - (height / 2) * Math.sin(theta)) / Math.cos(theta);
  const flat = pairs(lines.filter(isFlat), downAt, FARTHEST_APART * height);
  const upright = pairs(lines.filter((line) => !isFlat(line)), acrossAt, FARTHEST_APART * width);
  const quads = flat.flatMap((across) => upright.map((down) => cornersOf(across, down)));
  return quads.filter((quad): quad is Quad => quad !== null && isLikely(quad, width, height));
}

/** A pixel in from the edge, so that no line of table is left along the side of the page. */
function tucked(quad: Quad): Quad {
  const middle = quad.reduce((sum, { x, y }) => ({ x: sum.x + x / 4, y: sum.y + y / 4 }), { x: 0, y: 0 });
  return quad.map(({ x, y }) => {
    const share = 1 / Math.max(1, Math.hypot(middle.x - x, middle.y - y));
    return { x: x + (middle.x - x) * share, y: y + (middle.y - y) * share };
  }) as Quad;
}

/** `quad` comes back in shares of the photo. */
export function findCorners(picture: Grey): Found {
  const grey = blurred(picture, 1);
  const { width, height } = grey;
  let best: { quad: Quad; least: number; mean: number; total: number } | null = null;
  for (const quad of candidates(blurred(withoutPrint(picture), 2))) {
    const scored = score(grey, quad);
    if (scored.least >= WEAK_SIDE && scored.total > (best?.total ?? 0)) best = { quad, ...scored };
  }
  if (!best) return { quad: insetQuad(), isSure: false };
  const exact = tucked(refined(grey, best.quad));
  const isWhole = exact.every(({ x, y }) => x >= -1 && y >= -1 && x <= width && y <= height);
  const clamped = exact.map(({ x, y }) => ({ x: Math.min(1, Math.max(0, x / width)), y: Math.min(1, Math.max(0, y / height)) })) as Quad;
  if (!isConvex(scaled(clamped, width, height))) return { quad: insetQuad(), isSure: false };
  return { quad: clamped, isSure: isWhole && best.least >= SURE_SIDE && best.mean >= SURE_MEAN };
}
