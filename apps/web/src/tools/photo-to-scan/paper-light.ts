/**
 * How bright the bare paper is under every part of the page, so that the lamp and
 * the shadows can be divided out. The page is cut into small cells, each gives its
 * light tones, and print is bridged over. A large dark thing, such as a photo on
 * the sheet, is not paper, and neither is a thing of another colour than the
 * paper: there a smooth surface fitted to the rest stands in.
 */
import { solve } from "./solve";
import type { Pixels } from "./warp";

export type Light = { values: Float32Array; columns: number; rows: number; cell: number };

const CELLS_ACROSS = 64;
const LIGHT_TONES = 0.85;
/** Cells around one that print is bridged from. */
const REACH = 2;
/** Under this share of the smooth surface, a cell is taken for something on the paper; next to one, under the other. */
const [NOT_PAPER, EDGE_OF_IT] = [0.78, 0.92];
const FITS = 5;
/** A shadow has the colour of the paper. Further off than this, as a share of all the light, is another colour. */
const TINT = 0.022;

function lightTones({ data, width, height }: Pixels, cell: number, columns: number, rows: number): Float32Array {
  const values = new Float32Array(columns * rows * 3);
  const histogram = new Int32Array(256);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const [right, bottom] = [Math.min(width, (column + 1) * cell), Math.min(height, (row + 1) * cell)];
      for (let channel = 0; channel < 3; channel++) {
        histogram.fill(0);
        for (let y = row * cell; y < bottom; y++) for (let x = column * cell; x < right; x++) histogram[data[(y * width + x) * 4 + channel]]++;
        let left = (right - column * cell) * (bottom - row * cell) * (1 - LIGHT_TONES);
        let tone = 255;
        while (tone > 0 && (left -= histogram[tone]) > 0) tone--;
        values[(row * columns + column) * 3 + channel] = tone;
      }
    }
  }
  return values;
}

/** The largest, or smallest, of each cell and its neighbours. */
function spread(values: Float32Array, columns: number, rows: number, pick: (...n: number[]) => number): Float32Array {
  return values.map((_, i) => {
    const [column, row, channel] = [Math.floor(i / 3) % columns, Math.floor(i / 3 / columns), i % 3];
    let best = values[i];
    for (let dy = Math.max(0, row - REACH); dy <= Math.min(rows - 1, row + REACH); dy++) {
      for (let dx = Math.max(0, column - REACH); dx <= Math.min(columns - 1, column + REACH); dx++) best = pick(best, values[(dy * columns + dx) * 3 + channel]);
    }
    return best;
  });
}

const terms = (x: number, y: number) => [1, x, y, x * x, x * y, y * y];
const brightness = (values: Float32Array, cellIndex: number) => (values[cellIndex * 3] + values[cellIndex * 3 + 1] + values[cellIndex * 3 + 2]) / 3;

/** How much of a cell's light is red, green and blue, whatever its brightness. */
function tintOf(values: Float32Array, cellIndex: number): number[] {
  const tones = values.subarray(cellIndex * 3, cellIndex * 3 + 3);
  const sum = tones[0] + tones[1] + tones[2] || 1;
  return Array.from(tones, (tone) => tone / sum);
}

const apart = (one: number[], other: number[]) => Math.max(...one.map((share, i) => Math.abs(share - other[i])));

/** The tint most of the page has, channel by channel. */
function usualTint(values: Float32Array, count: number): number[] {
  const tints = Array.from({ length: count }, (_, i) => tintOf(values, i));
  return [0, 1, 2].map((channel) => tints.map((tint) => tint[channel]).sort()[count >> 1]);
}

/** A smooth surface through the cells that look like paper, one for each colour. */
function surface(values: Float32Array, columns: number, rows: number): Float32Array {
  const count = columns * rows;
  const at = Array.from({ length: count }, (_, i) => terms((i % columns) / columns, Math.floor(i / columns) / rows));
  const usual = usualTint(values, count);
  let isPaper = at.map((_, i) => apart(tintOf(values, i), usual) < 2 * TINT);
  const fit = new Float32Array(values.length);
  for (let round = 0; round < FITS; round++) {
    for (let channel = 0; channel < 3; channel++) {
      const rowsOf = at[0].map((_, a) => [...at[0].map((_, b) => at.reduce((sum, t, i) => sum + (isPaper[i] ? t[a] * t[b] : 0), a === b ? 1e-6 : 0)), at.reduce((sum, t, i) => sum + (isPaper[i] ? t[a] * values[i * 3 + channel] : 0), 0)]);
      const weights = solve(rowsOf);
      for (let i = 0; i < count; i++) fit[i * 3 + channel] = weights ? at[i].reduce((sum, term, k) => sum + term * weights[k], 0) : 255;
    }
    const [share, tint] = round < 2 ? [NOT_PAPER, 2 * TINT] : [EDGE_OF_IT, TINT];
    isPaper = isPaper.map((_, i) => brightness(values, i) > brightness(fit, i) * share && apart(tintOf(values, i), tintOf(fit, i)) < tint);
  }
  return fit;
}

/** Cells that are something on the paper: clearly dark ones, what hangs on to them, and coloured ones. */
function onThePaper(values: Float32Array, fit: Float32Array, columns: number): boolean[] {
  const below = (i: number, share: number) => brightness(values, i) < brightness(fit, i) * share;
  const marked = Array.from({ length: values.length / 3 }, (_, i) => below(i, NOT_PAPER));
  const queue = marked.flatMap((isMarked, i) => (isMarked ? [i] : []));
  for (let i = queue.pop(); i !== undefined; i = queue.pop()) {
    for (const next of [i - columns, i + columns, i % columns ? i - 1 : -1, (i + 1) % columns ? i + 1 : -1]) {
      if (next >= 0 && next < marked.length && !marked[next] && below(next, EDGE_OF_IT)) {
        marked[next] = true;
        queue.push(next);
      }
    }
  }
  return marked.map((isMarked, i) => isMarked || apart(tintOf(values, i), tintOf(fit, i)) > TINT);
}

export function paperLight(page: Pixels): Light {
  const cell = Math.max(4, Math.round(page.width / CELLS_ACROSS));
  const [columns, rows] = [Math.ceil(page.width / cell), Math.ceil(page.height / cell)];
  const tones = lightTones(page, cell, columns, rows);
  const bridged = spread(spread(tones, columns, rows, Math.max), columns, rows, Math.min);
  const fit = surface(bridged, columns, rows);
  const marked = onThePaper(bridged, fit, columns);
  return { values: bridged.map((value, i) => Math.max(1, marked[Math.floor(i / 3)] ? fit[i] : value)), columns, rows, cell };
}
