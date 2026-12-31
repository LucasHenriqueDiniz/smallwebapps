/**
 * The true proportion of a sheet seen at an angle. The average of its sides is
 * off as soon as it leans away, so this follows Zhang and He, "Whiteboard
 * scanning and image enhancement" (2002): a camera with square pixels looking
 * through the middle of the photo, whose focal length the corners give.
 */
import { sideLengths, type Point, type Quad } from "./quad";

type Vector = [number, number, number];

const cross = (a: Vector, b: Vector): Vector => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Focal lengths a phone or a camera can have, as shares of the photo's diagonal, and a phone's usual one. */
const [SHORTEST_LENS, LONGEST_LENS, PHONE_LENS] = [0.45, 3, 0.62];

/** Width over height of the sheet. `quad` is in pixels of a photo `width` by `height`. */
export function proportion(quad: Quad, width: number, height: number): number {
  const centred = ({ x, y }: Point): Vector => [x - width / 2, y - height / 2, 1];
  const [m1, m2, m4, m3] = quad.map(centred);
  const k2 = dot(cross(m1, m4), m3) / dot(cross(m2, m4), m3);
  const k3 = dot(cross(m1, m4), m2) / dot(cross(m3, m4), m2);
  const n2: Vector = [k2 * m2[0] - m1[0], k2 * m2[1] - m1[1], k2 - 1];
  const n3: Vector = [k3 * m3[0] - m1[0], k3 * m3[1] - m1[1], k3 - 1];

  const diagonal = Math.hypot(width, height);
  const squared = -(n2[0] * n3[0] + n2[1] * n3[1]) / (n2[2] * n3[2]);
  // Sides that are parallel on the photo say nothing about the lens.
  const isTold = Math.abs(n2[2]) > 0.01 && Math.abs(n3[2]) > 0.01 && squared > (SHORTEST_LENS * diagonal) ** 2 && squared < (LONGEST_LENS * diagonal) ** 2;
  const f = isTold ? Math.sqrt(squared) : PHONE_LENS * diagonal;
  const length = ([x, y, z]: Vector) => Math.hypot(x / f, y / f, z);
  const ratio = length(n2) / length(n3);
  if (Number.isFinite(ratio) && ratio > 0) return ratio;
  const [top, right, bottom, left] = sideLengths(quad);
  return (top + bottom) / (right + left);
}

export type PaperName = "a4" | "letter";
export const PAPER_MM = { a4: [210, 297], letter: [215.9, 279.4] } as const;
const SNAP_WITHIN = 0.035;

/** The paper this proportion is, give or take a few percent. */
export function paperOf(ratio: number): PaperName | null {
  const long = ratio > 1 ? ratio : 1 / ratio;
  const names = Object.keys(PAPER_MM) as PaperName[];
  return names.find((name) => Math.abs(long / (PAPER_MM[name][1] / PAPER_MM[name][0]) - 1) < SNAP_WITHIN) ?? null;
}

export function snapped(ratio: number): number {
  const paper = paperOf(ratio);
  if (!paper) return ratio;
  const [short, long] = PAPER_MM[paper];
  return ratio > 1 ? long / short : short / long;
}
