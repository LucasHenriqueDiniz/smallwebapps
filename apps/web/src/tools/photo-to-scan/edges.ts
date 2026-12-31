/** Where brightness changes on a small grey copy of the photo, and the straight lines those changes make. */

export type Grey = { data: Uint8ClampedArray | Float32Array; width: number; height: number };
/** x·cos + y·sin = rho */
export type Line = { theta: number; rho: number };

/** Lying nearer to flat than to upright on the photo. */
export const isFlat = ({ theta }: Line) => Math.abs(theta - Math.PI / 2) <= Math.PI / 4;

/** A box blur, along and then down. */
export function blurred({ data, width, height }: Grey, radius = 2): Grey {
  const pass = (from: ArrayLike<number>, step: number, length: number, count: number, next: number) => {
    const to = new Float32Array(width * height);
    for (let line = 0; line < count; line++) {
      for (let i = 0; i < length; i++) {
        let sum = 0;
        for (let d = -radius; d <= radius; d++) sum += from[line * next + Math.min(length - 1, Math.max(0, i + d)) * step];
        to[line * next + i * step] = sum / (2 * radius + 1);
      }
    }
    return to;
  };
  return { data: pass(pass(data, 1, width, height, width), width, height, width, 1), width, height };
}

/** The brightest, or darkest, within `radius` of each pixel, along and then down. */
function extreme({ data, width, height }: Grey, radius: number, pick: (a: number, b: number) => number): Grey {
  const pass = (from: ArrayLike<number>, isDown: boolean) => {
    const to = new Float32Array(width * height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let best = from[y * width + x];
        for (let d = -radius; d <= radius; d++) {
          const [u, v] = isDown ? [x, Math.min(height - 1, Math.max(0, y + d))] : [Math.min(width - 1, Math.max(0, x + d)), y];
          best = pick(best, from[v * width + u]);
        }
        to[y * width + x] = best;
      }
    }
    return to;
  };
  return { data: pass(pass(data, false), true), width, height };
}

/**
 * The picture without what is thin and dark, such as print. The rows of a page
 * make straighter lines than its sides do, and would be taken for them.
 */
export const withoutPrint = (grey: Grey, radius = 4) => extreme(extreme(grey, radius, Math.max), radius, Math.min);

/** Only changes this strong, in levels of grey to the pixel, twice over. */
const WEAKEST = 14;

type Edge = { x: number; y: number; angle: number };

function edgesOf({ data, width, height }: Grey): Edge[] {
  const found: Edge[] = [];
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const at = y * width + x;
      const [gx, gy] = [data[at + 1] - data[at - 1], data[at + width] - data[at - width]];
      if (Math.hypot(gx, gy) * 2 >= WEAKEST) found.push({ x, y, angle: Math.atan2(gy, gx) });
    }
  }
  return found;
}

const DEGREES = 180;
/** An edge votes only for lines that run across its own change, give or take this many degrees. */
const SPREAD = 4;
/** This many of each way, so that rows of print cannot crowd out the sides of the sheet. */
const MOST_EACH_WAY = 16;
/** Two peaks closer than this, in degrees and pixels, are one line. */
const [SAME_ANGLE, SAME_PLACE] = [10, 12];
/** A line has to be seen along this share of the shorter side. */
const SHORTEST = 0.14;

/** The strongest straight lines, by a Hough transform. */
export function linesOf(grey: Grey): Line[] {
  const reach = Math.ceil(Math.hypot(grey.width, grey.height));
  const votes = new Float32Array(DEGREES * (2 * reach + 1));
  const [cos, sin] = [Math.cos, Math.sin].map((of) => Array.from({ length: DEGREES }, (_, degree) => of((degree * Math.PI) / DEGREES)));
  for (const { x, y, angle } of edgesOf(grey)) {
    const middle = Math.round((angle * DEGREES) / Math.PI);
    for (let d = -SPREAD; d <= SPREAD; d++) {
      const degree = (middle + d + 2 * DEGREES) % DEGREES;
      votes[degree * (2 * reach + 1) + Math.round(x * cos[degree] + y * sin[degree]) + reach]++;
    }
  }
  return peaks(votes, reach, Math.min(grey.width, grey.height) * SHORTEST);
}

function peaks(votes: Float32Array, reach: number, least: number): Line[] {
  const strong: number[] = [];
  votes.forEach((count, i) => { if (count >= least) strong.push(i); });
  strong.sort((a, b) => votes[b] - votes[a]);
  const kept: { degree: number; rho: number }[] = [];
  const count = [0, 0];
  for (const i of strong) {
    const [degree, rho] = [Math.floor(i / (2 * reach + 1)), (i % (2 * reach + 1)) - reach];
    const isSame = kept.some((other) => {
      const apart = Math.abs(other.degree - degree);
      // At 0 and 180 degrees the same line has its rho the other way round.
      return apart < SAME_ANGLE ? Math.abs(other.rho - rho) < SAME_PLACE : apart > DEGREES - SAME_ANGLE && Math.abs(other.rho + rho) < SAME_PLACE;
    });
    const way = isFlat({ theta: (degree * Math.PI) / DEGREES, rho }) ? 0 : 1;
    if (!isSame && count[way] < MOST_EACH_WAY) {
      count[way]++;
      kept.push({ degree, rho });
    }
  }
  return kept.map(({ degree, rho }) => ({ theta: (degree * Math.PI) / DEGREES, rho }));
}

/** Where two lines cross, or null for two that run side by side. */
export function crossing(a: Line, b: Line) {
  const det = Math.sin(b.theta - a.theta);
  if (Math.abs(det) < 0.05) return null;
  return { x: (a.rho * Math.sin(b.theta) - b.rho * Math.sin(a.theta)) / det, y: (b.rho * Math.cos(a.theta) - a.rho * Math.cos(b.theta)) / det };
}
