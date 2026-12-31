/** Where pdf.js puts each letter: the same sums its canvas makes, without the canvas. */
import { at, IDENTITY, type Matrix, type Point } from "./geometry";

export type Font = { fontMatrix?: number[]; vertical?: boolean };
export type Glyph = { width: number; isSpace: boolean; unicode: string };

export type TextState = {
  font: Font | null; size: number; direction: number; matrix: Matrix;
  x: number; y: number; lineX: number; lineY: number;
  charSpacing: number; wordSpacing: number; scale: number; leading: number; rise: number; mode: number;
};

export const startText: TextState = {
  font: null, size: 0, direction: 1, matrix: IDENTITY, x: 0, y: 0, lineX: 0, lineY: 0,
  charSpacing: 0, wordSpacing: 0, scale: 1, leading: 0, rise: 0, mode: 0,
};

const move = (text: TextState, x: number, y: number): TextState => ({ ...text, lineX: text.lineX + x, lineY: text.lineY + y, x: text.lineX + x, y: text.lineY + y });

/** The operators that only move the pen or change how it writes. */
export const textOps: Record<string, (text: TextState, args: number[]) => TextState> = {
  beginText: (text) => ({ ...text, matrix: IDENTITY, x: 0, y: 0, lineX: 0, lineY: 0 }),
  setTextMatrix: (text, [matrix]) => ({ ...text, matrix: Array.from(matrix as unknown as Matrix), x: 0, y: 0, lineX: 0, lineY: 0 }),
  setCharSpacing: (text, [charSpacing]) => ({ ...text, charSpacing }),
  setWordSpacing: (text, [wordSpacing]) => ({ ...text, wordSpacing }),
  setHScale: (text, [percent]) => ({ ...text, scale: percent / 100 }),
  setLeading: (text, [leading]) => ({ ...text, leading: -leading }),
  setTextRise: (text, [rise]) => ({ ...text, rise }),
  setTextRenderingMode: (text, [mode]) => ({ ...text, mode }),
  moveText: (text, [x, y]) => move(text, x, y),
  setLeadingMoveText: (text, [x, y]) => move({ ...text, leading: y }, x, y),
  nextLine: (text) => move(text, 0, text.leading),
};

/** From just under the line to about the height of a capital, in heights of the text. */
const [LOW, HIGH] = [-0.15, 0.7];

export type Placed = { box: Point[]; low: Point; high: Point };

/** The place of every letter that leaves a mark, in the page's units before its own transform, and the pen after them. */
export function placed(text: TextState, glyphs: readonly (Glyph | number)[]): { letters: Placed[]; after: TextState } {
  const { size, direction, matrix, charSpacing, wordSpacing, font } = text;
  const unit = font?.fontMatrix?.[0] ?? 0.001;
  const scale = text.scale * direction;
  const baseline = text.y + text.rise;
  const letters: Placed[] = [];
  let along = 0;
  for (const glyph of glyphs) {
    if (typeof glyph === "number") {
      along -= (glyph * size) / 1000;
      continue;
    }
    const width = glyph.width * size * unit;
    if (!glyph.isSpace && glyph.unicode.trim() !== "") {
      const [from, to] = [text.x + along * scale, text.x + (along + width) * scale];
      const point = (x: number, height: number) => at(matrix, x, baseline + height * size);
      letters.push({ box: [point(from, LOW), point(to, LOW), point(to, HIGH), point(from, HIGH)], low: point((from + to) / 2, 0.1), high: point((from + to) / 2, 0.45) });
    }
    along += width + ((glyph.isSpace ? wordSpacing : 0) + charSpacing) * direction;
  }
  return { letters, after: { ...text, x: text.x + along * scale } };
}
