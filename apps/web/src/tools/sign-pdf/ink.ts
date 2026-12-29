/** Pixels as a canvas gives them: four bytes each, red, green, blue and how solid. */
export type Pixels = { data: Uint8ClampedArray; width: number; height: number };
export type Color = readonly [red: number, green: number, blue: number];
export type Bounds = { x: number; y: number; w: number; h: number };

/** Solid enough to be ink and not the soft edge of a stroke. */
const SOLID = 96;
/** A row or column with fewer solid pixels than this holds a speck of dust, not a stroke. */
const FEWEST_IN_LINE = 2;

/** The part of the picture that has ink on it, or null when there is none. */
export function inkBounds({ data, width, height }: Pixels): Bounds | null {
  const [columns, rows] = [new Uint32Array(width), new Uint32Array(height)];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < SOLID) continue;
      columns[x]++;
      rows[y]++;
    }
  }
  const hasInk = (count: number) => count >= FEWEST_IN_LINE;
  const [left, top] = [columns.findIndex(hasInk), rows.findIndex(hasInk)];
  if (left < 0 || top < 0) return null;
  return { x: left, y: top, w: columns.findLastIndex(hasInk) - left + 1, h: rows.findLastIndex(hasInk) - top + 1 };
}

/** How dark ink is beside the paper around it: at the first all paper, at the second all ink. */
const [PAPER_AT, INK_AT] = [0.84, 0.6];
/** The paper is measured in squares this many to the long side, so a shadow across the page does not count as ink. */
const NEIGHBOURHOODS = 10;

/**
 * Takes the paper out of a photo of a signature, in place. Every pixel is compared
 * with the paper near it, then becomes the chosen ink, more or less solid. Returns
 * the share of the photo that turned out to be ink.
 */
export function dropPaper(pixels: Pixels, [red, green, blue]: Color): number {
  const { data, width, height } = pixels;
  const light = lightness(pixels);
  const reach = Math.max(4, Math.round(Math.max(width, height) / NEIGHBOURHOODS));
  const around = average(light, null, width, height, reach);
  // The second time without the ink, which would pull its own background down.
  const paper = average(light, (i) => light[i] >= around[i] * 0.96, width, height, reach);
  let inked = 0;
  for (let i = 0; i < light.length; i++) {
    const share = Math.min(1, Math.max(0, (PAPER_AT - light[i] / Math.max(1, paper[i])) / (PAPER_AT - INK_AT)));
    data.set([red, green, blue, Math.round(share * 255)], i * 4);
    if (share > 0.4) inked++;
  }
  return inked / light.length;
}

function lightness({ data, width, height }: Pixels): Float32Array {
  const light = new Float32Array(width * height);
  for (let i = 0; i < light.length; i++) light[i] = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11;
  return light;
}

/** The mean of the square around each pixel, counting only the ones `counts` accepts. */
function average(values: Float32Array, counts: ((i: number) => boolean) | null, width: number, height: number, reach: number): Float32Array {
  const stride = width + 1;
  // Running totals from the top left corner: any square is then four lookups.
  const [total, seen] = [new Float64Array(stride * (height + 1)), new Float64Array(stride * (height + 1))];
  for (let y = 0; y < height; y++) {
    let [rowTotal, rowSeen] = [0, 0];
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (!counts || counts(i)) {
        rowTotal += values[i];
        rowSeen++;
      }
      const at = (y + 1) * stride + x + 1;
      total[at] = total[at - stride] + rowTotal;
      seen[at] = seen[at - stride] + rowSeen;
    }
  }
  const means = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    const [top, bottom] = [Math.max(0, y - reach) * stride, Math.min(height, y + reach + 1) * stride];
    for (let x = 0; x < width; x++) {
      const [left, right] = [Math.max(0, x - reach), Math.min(width, x + reach + 1)];
      const sum = (table: Float64Array) => table[bottom + right] - table[bottom + left] - table[top + right] + table[top + left];
      const count = sum(seen);
      means[y * width + x] = count > 0 ? sum(total) / count : values[y * width + x];
    }
  }
  return means;
}
