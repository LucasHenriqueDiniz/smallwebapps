/**
 * Which words are under the boxes, and where else the same words are still in
 * plain sight. pdf.js says where a run of text starts and how wide it is, not
 * where each letter falls, so the place of a word inside it is estimated.
 */
import { drawn, holds, type Place } from "@/components/tools/boxes/box";

export type TextRun = { str: string; transform: number[]; width: number; height: number };
/** From the page's own units to the screen's, and the size of the page there. */
export type View = { width: number; height: number; convertToViewportPoint: (x: number, y: number) => number[] };

export type Word = { text: string; box: Place; line: number };
export type Term = { text: string; flat: string };
export type Found = { term: string; pages: number[] };
/** The words of one page that the boxes cover only in part. */
export type CutPage = { page: number; words: string[] };

/** Shorter than this is "of" or "St.", which is on every page and tells nothing. */
const SHORTEST = 4;
/** These put no space between words, so a run of them is a whole sentence and a box over part of it cuts nothing. */
const UNSPACED = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}\p{sc=Lao}\p{sc=Khmer}\p{sc=Myanmar}]/u;
/** Less than the first is a box that reached into the line beside it. More than the second is covered: the place of a letter is only estimated. */
const [TOUCHED, COVERED] = [0.25, 0.8];
/** Below and above the line the letters are written on, in heights of the text. */
const [BELOW, ABOVE] = [0.1, 0.7];
/** How wide a letter is beside the others, roughly, in most fonts. */
const WIDTHS: [RegExp, number][] = [[/\s/, 0.28], [/[il.,:;'|!jtfr()[\]\-/I]/, 0.32], [/[mwMW@%]/, 0.85], [/\d/, 0.56], [/\p{Lu}/u, 0.68]];
const widthOf = (letter: string) => WIDTHS.find(([which]) => which.test(letter))?.[1] ?? 0.52;

export const flat = (text: string) => text.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
const trimmed = (text: string) => text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

export function wordsOf({ str, transform: [a, b, c, d, x, y], width, height }: TextRun, view: View): Word[] {
  const along = Math.hypot(a, b) || 1;
  const up = Math.hypot(c, d) || 1;
  const tall = height || up;
  const [ux, uy, vx, vy] = [a / along, b / along, c / up, d / up];
  const line = Math.round(x * -uy + y * ux);
  const places = [0];
  for (const letter of str) places.push(places[places.length - 1] + widthOf(letter));
  const scale = width / (places[places.length - 1] || 1);
  return [...str.matchAll(/\S+/g)].map(({ 0: text, index }) => {
    // Counted in letters and not in string positions, which differ outside the basic alphabet.
    const first = [...str.slice(0, index)].length;
    const [from, to] = [places[first] * scale, places[first + [...text].length] * scale];
    const corners = [[from, -BELOW], [to, -BELOW], [from, ABOVE], [to, ABOVE]].map(([s, t]) =>
      view.convertToViewportPoint(x + ux * s + vx * tall * t, y + uy * s + vy * tall * t));
    const [xs, ys] = [corners.map(([px]) => px / view.width), corners.map(([, py]) => py / view.height)];
    const box = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
    return { text, box, line };
  });
}

/** A quarter of a letter at each end is not enough to call a word covered. */
function isUnder({ box, text }: Word, mark: Place): boolean {
  const isLevel = box.w >= box.h;
  const spare = (isLevel ? box.w : box.h) / [...text].length / 4;
  const [dx, dy] = isLevel ? [spare, 0] : [0, spare];
  return mark.x < box.x + box.w - dx && mark.x + mark.w > box.x + dx && mark.y < box.y + box.h - dy && mark.y + mark.h > box.y + dy;
}

/** How much of a place the boxes cover together, from 0 to 1. Cut along their sides, each piece of it is covered whole or not at all. */
function shareUnder({ x, y, w, h }: Place, marks: readonly Place[]): number {
  const cuts = (from: number, to: number, sides: number[]) => [from, ...sides.filter((side) => side > from && side < to).sort((a, b) => a - b), to];
  const columns = cuts(x, x + w, marks.flatMap((mark) => [mark.x, mark.x + mark.w]));
  const rows = cuts(y, y + h, marks.flatMap((mark) => [mark.y, mark.y + mark.h]));
  let covered = 0;
  for (let i = 1; i < columns.length; i++) {
    for (let j = 1; j < rows.length; j++) {
      const middle = { x: (columns[i - 1] + columns[i]) / 2, y: (rows[j - 1] + rows[j]) / 2 };
      if (marks.some((mark) => holds(mark, middle))) covered += (columns[i] - columns[i - 1]) * (rows[j] - rows[j - 1]);
    }
  }
  return covered / (w * h);
}

/** A word the boxes cover in part, so that some of it can still be read. */
export function isCut({ text, box: { x, y, w, h } }: Word, marks: readonly Place[]): boolean {
  const plain = flat(trimmed(text));
  if ([...plain].length < SHORTEST || UNSPACED.test(plain)) return false;
  // The crop of a page can leave part of a word outside, where nobody reads it.
  const seen = drawn({ x, y }, { x: x + w, y: y + h });
  if (seen.w === 0 || seen.h === 0) return false;
  const near = marks.filter((mark) => mark.x < seen.x + seen.w && mark.x + mark.w > seen.x && mark.y < seen.y + seen.h && mark.y + mark.h > seen.y);
  const share = shareUnder(seen, near);
  return share >= TOUCHED && share <= COVERED;
}

/** Each cut word of a page once, as it is written. */
export const cutOf = (words: readonly Word[], marks: readonly Place[]) => [...new Set(words.filter((word) => isCut(word, marks)).map(({ text }) => trimmed(text)))];

/** Splits the words of a page into the ones some box touches and the ones left to read. */
export function split(words: readonly Word[], boxes: readonly Place[]) {
  const under = boxes.map((box) => words.filter((word) => isUnder(word, box)));
  const hidden = new Set(under.flat());
  return { under, rest: words.filter((word) => !hidden.has(word)) };
}

/**
 * What to look for elsewhere: each covered word, and the words of one line under
 * one box read together, so a number cut in three pieces is still found whole.
 */
export function termsOf(under: readonly (readonly Word[])[]): Term[] {
  const terms = new Map<string, string>();
  const add = (text: string) => {
    const plain = trimmed(text);
    if ([...flat(plain)].length >= SHORTEST) terms.set(flat(plain), plain);
  };
  for (const words of under) {
    const lines = new Map<number, string[]>();
    for (const { text, line } of words) lines.set(line, [...(lines.get(line) ?? []), text]);
    for (const line of lines.values()) add(line.join(" "));
    words.forEach(({ text }) => add(text));
  }
  return [...terms].map(([key, text]) => ({ flat: key, text }));
}

/** Numbers first, then the longest: what most likely matters. A piece found where its whole is found is left out. */
export function elsewhere(terms: readonly Term[], pages: readonly { page: number; text: string }[]): Found[] {
  const rank = ({ flat: text }: Term) => (/\d/.test(text) ? 1000 : 0) + text.length;
  const found: (Term & { pages: number[] })[] = [];
  for (const term of [...terms].sort((a, b) => rank(b) - rank(a))) {
    const on = pages.filter(({ text }) => flat(text).includes(term.flat)).map(({ page }) => page);
    const isSaid = found.some((other) => other.flat.includes(term.flat) && on.every((page) => other.pages.includes(page)));
    if (on.length > 0 && !isSaid) found.push({ ...term, pages: on });
  }
  return found.map(({ text, pages: on }) => ({ term: text, pages: on }));
}
