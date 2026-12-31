import { SAFE_AREA } from "@/lib/picture";

const [SHARPEST, USUAL] = [300, 200];
/** Up to here a page is small enough to be drawn at the sharpest: a sheet of A5 is. */
const SMALL = 4_500_000;
const LONGEST_SIDE = 16_384;

/** Pixels for each point of a page of this size: 200 dots an inch, 300 for a small one, less for one too large for a phone. */
export function scaleFor(width: number, height: number): number {
  const sharpest = SHARPEST / 72;
  const wanted = width * height * sharpest ** 2 <= SMALL ? sharpest : USUAL / 72;
  return Math.min(wanted, Math.sqrt(SAFE_AREA / (width * height)), LONGEST_SIDE / Math.max(width, height));
}
