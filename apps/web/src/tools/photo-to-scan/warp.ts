/** Lays the sheet flat: each pixel of the page is read from where it is on the photo. */
import { homography, rectangle } from "./homography";
import type { Quad } from "./quad";

export type Pixels = { data: Uint8ClampedArray<ArrayBuffer>; width: number; height: number };

/** `quad` is in pixels of `photo`. */
export function warp(photo: Pixels, quad: Quad, width: number, height: number): Pixels {
  const h = homography(rectangle(width, height), quad);
  if (!h) throw new Error("The corners are in a line");
  const out = new Uint8ClampedArray(width * height * 4).fill(255);
  const { data, width: across, height: down } = photo;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // The middle of the pixel, on both sides.
      const [px, py] = [x + 0.5, y + 0.5];
      const w = h[6] * px + h[7] * py + 1;
      const u = Math.min(across - 1, Math.max(0, (h[0] * px + h[1] * py + h[2]) / w - 0.5));
      const v = Math.min(down - 1, Math.max(0, (h[3] * px + h[4] * py + h[5]) / w - 0.5));
      const [left, top] = [u | 0, v | 0];
      const [fx, fy] = [u - left, v - top];
      const a = (top * across + left) * 4;
      const b = a + (left < across - 1 ? 4 : 0);
      const c = a + (top < down - 1 ? across * 4 : 0);
      const d = c + (b - a);
      const at = (y * width + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        const above = data[a + channel] + (data[b + channel] - data[a + channel]) * fx;
        const below = data[c + channel] + (data[d + channel] - data[c + channel]) * fx;
        out[at + channel] = above + (below - above) * fy;
      }
    }
  }
  return { data: out, width, height };
}
