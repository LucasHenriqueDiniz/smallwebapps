/**
 * Fitting text in a poster. SVG does not wrap, and a poster is also drawn at
 * build time where no browser can measure, so the widths of the two fonts are
 * kept here, in hundredths of an em, rounded up in groups.
 */
export type Font = "display" | "body";

type Widths = { tracking: number; groups: [width: number, letters: string][] };

const WIDTHS: Record<Font, Widths> = {
  // Bricolage Grotesque 800 at its largest optical size, set tight.
  display: {
    tracking: -3,
    groups: [
      [20, " ',’"], [24, "|il.;I"], [30, "()/:j!`{}[]"], [32, "-1J"], [41, '"\\tfr?'], [48, "<>*+L=×"], [52, "z~7Fs"],
      [55, "T^_Eacekvygx"], [58, "2Zhnu5oq$3bdp"], [61, "6PS09Y#48B"], [65, "DKRCUXHVG"], [70, "OQAN&"], [80, "w"], [86, "Mm"], [95, "W@%"],
    ],
  },
  // Instrument Sans 600.
  body: {
    tracking: 0,
    groups: [
      [19, " "], [25, "'’|,.Ii"], [28, "jl!:;"], [35, "/()`"], [41, "1f}r*t"], [45, '"J[\\]{-'], [53, "<>sz_+="],
      [56, "^avy~ck"], [59, "275?ex3FLu"], [64, "o8hn46Zbdgpq9E$BS"], [69, "RPT0"], [73, "UXYKw#AHNV"], [79, "CDG&%"], [90, "OQ@M"], [94, "m"], [108, "W"],
    ],
  },
};

const OTHER_LETTER = 66;
const FULL_WIDTH = 100;
/** Chinese, Japanese, Korean and most emoji take a full em. */
const isFullWidth = (letter: string) => /[\u1100-\u11ff\u2e80-\ud7a3\uf900-\ufaff\uff00-\uffef]|\p{Extended_Pictographic}/u.test(letter);

const tables = Object.fromEntries(
  Object.entries(WIDTHS).map(([font, { groups }]) => [font, new Map(groups.flatMap(([width, letters]) => [...letters].map((letter) => [letter, width] as const)))]),
) as Record<Font, Map<string, number>>;

export const trackingOf = (font: Font) => WIDTHS[font].tracking / 100;

/** The width of a line at a given size, never less than what the browser draws. */
export function widthOf(text: string, font: Font, size: number): number {
  let total = 0;
  for (const letter of text) total += (tables[font].get(letter) ?? (isFullWidth(letter) ? FULL_WIDTH : OTHER_LETTER)) + WIDTHS[font].tracking;
  return (total * size) / 100;
}

/** The largest size, up to `size`, at which the line fits. */
export const fitSize = (text: string, font: Font, size: number, room: number) => Math.min(size, (size * room) / widthOf(text, font, size));

function clip(text: string, font: Font, size: number, room: number): string {
  if (widthOf(text, font, size) <= room) return text;
  let letters = [...text];
  while (letters.length > 1 && widthOf(`${letters.join("")}…`, font, size) > room) letters = letters.slice(0, -1);
  return `${letters.join("").trimEnd()}…`;
}

/** Breaks at spaces into at most `limit` lines; what is left over ends in "…". */
export function wrap(text: string, font: Font, size: number, room: number, limit: number): string[] {
  const lines: string[] = [];
  const words = text.split(/\s+/).filter(Boolean);
  while (words.length > 0 && lines.length < limit) {
    let line = words.shift() ?? "";
    while (words.length > 0 && widthOf(`${line} ${words[0]}`, font, size) <= room) line += ` ${words.shift()}`;
    lines.push(line);
  }
  if (words.length > 0) lines.push(`${lines.pop()} ${words.join(" ")}`);
  return lines.map((line) => clip(line, font, size, room));
}
