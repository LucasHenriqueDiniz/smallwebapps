/** The looks of a scanned page. */
import { paperLight, type Light } from "./paper-light";
import type { Pixels } from "./warp";

export type Look = "colour" | "grey" | "bw" | "asis";

/** Of the paper's own brightness: from here up is white, and from here down black. */
const [WHITE, BLACK] = [0.93, 0.08];

/** Divides the light out, mixing the four cells around each pixel. */
export function levelled(page: Pixels, light: Light = paperLight(page)): Pixels {
  const { data, width, height } = page;
  const { values, columns, rows, cell } = light;
  const out = new Uint8ClampedArray(data.length).fill(255);
  const place = (position: number, cells: number) => {
    const at = Math.min(cells - 1, Math.max(0, position / cell - 0.5));
    const first = Math.min(Math.max(0, cells - 2), at | 0);
    return [first, Math.min(cells - 1, first + 1), at - first] as const;
  };
  for (let y = 0; y < height; y++) {
    const [top, bottom, fy] = place(y + 0.5, rows);
    for (let x = 0; x < width; x++) {
      const [left, right, fx] = place(x + 0.5, columns);
      const at = (y * width + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        const value = (row: number, column: number) => values[(row * columns + column) * 3 + channel];
        const above = value(top, left) + (value(top, right) - value(top, left)) * fx;
        const below = value(bottom, left) + (value(bottom, right) - value(bottom, left)) * fx;
        const share = data[at + channel] / (above + (below - above) * fy);
        out[at + channel] = ((share - BLACK) / (WHITE - BLACK)) * 255;
      }
    }
  }
  return { data: out, width, height };
}

export const lumaOf = (data: Uint8ClampedArray, at: number) => 0.299 * data[at] + 0.587 * data[at + 1] + 0.114 * data[at + 2];

function greyed(page: Pixels): Pixels {
  const { data } = page;
  for (let at = 0; at < data.length; at += 4) data[at] = data[at + 1] = data[at + 2] = lumaOf(data, at);
  return page;
}

/** Ink where a pixel is darker than what is around it; a solid dark patch is ink too. */
const [BELOW_AROUND, ALWAYS_INK, NEVER_INK] = [0.86, 110, 215];

function thresholded(page: Pixels): Pixels {
  const { data, width, height } = page;
  const sums = new Float64Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    for (let x = 0, row = 0; x < width; x++) {
      row += data[(y * width + x) * 4];
      sums[(y + 1) * (width + 1) + x + 1] = sums[y * (width + 1) + x + 1] + row;
    }
  }
  const reach = Math.max(8, Math.round(width / 80));
  for (let y = 0; y < height; y++) {
    const [top, bottom] = [Math.max(0, y - reach), Math.min(height, y + reach + 1)];
    for (let x = 0; x < width; x++) {
      const [left, right] = [Math.max(0, x - reach), Math.min(width, x + reach + 1)];
      const sum = sums[bottom * (width + 1) + right] - sums[top * (width + 1) + right] - sums[bottom * (width + 1) + left] + sums[top * (width + 1) + left];
      const around = sum / ((bottom - top) * (right - left));
      const at = (y * width + x) * 4;
      const tone = data[at];
      data[at] = data[at + 1] = data[at + 2] = tone < ALWAYS_INK || tone < Math.min(NEVER_INK, around * BELOW_AROUND) ? 0 : 255;
    }
  }
  return page;
}

export function cleaned(page: Pixels, look: Look): Pixels {
  if (look === "asis") return page;
  const flat = levelled(page);
  if (look === "colour") return flat;
  return look === "grey" ? greyed(flat) : thresholded(greyed(flat));
}

/** One bit a pixel, each row starting on a byte, 1 for white. */
export function oneBit({ data, width, height }: Pixels): Uint8Array {
  const stride = Math.ceil(width / 8);
  const out = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) if (data[(y * width + x) * 4] > 127) out[y * stride + (x >> 3)] |= 128 >> (x & 7);
  }
  return out;
}
