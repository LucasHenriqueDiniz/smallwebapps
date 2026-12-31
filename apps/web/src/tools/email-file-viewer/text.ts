/** A plain text body cut into quoted blocks and links, to be drawn as text and never as markup. */
export type Piece = { text: string; href?: string };
export type Block = { depth: number; pieces: Piece[] };

const QUOTE = /^((?:\s?>)+)\s?/;
const LINK = /\b(https?:\/\/[^\s<>"'`]+|www\.[^\s<>"'`]+\.[^\s<>"'`]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/gi;
/** Punctuation that ends the sentence, not the address. */
const AFTER_LINK = /[.,;:!?)\]}>]+$/;

export function piecesOf(line: string): Piece[] {
  const pieces: Piece[] = [];
  let done = 0;
  for (const match of line.matchAll(LINK)) {
    const found = match[0].replace(AFTER_LINK, "");
    if (match.index > done) pieces.push({ text: line.slice(done, match.index) });
    const href = /^https?:/i.test(found) ? found : /^www\./i.test(found) ? `https://${found}` : `mailto:${found}`;
    pieces.push({ text: found, href });
    done = match.index + found.length;
  }
  if (done < line.length) pieces.push({ text: line.slice(done) });
  return pieces;
}

export function blocksOf(text: string): Block[] {
  const blocks: { depth: number; lines: string[] }[] = [];
  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    const marks = QUOTE.exec(line)?.[0] ?? "";
    const depth = marks.split(">").length - 1;
    const last = blocks[blocks.length - 1];
    if (last?.depth === depth) last.lines.push(line.slice(marks.length));
    else blocks.push({ depth, lines: [line.slice(marks.length)] });
  }
  return blocks
    .map(({ depth, lines }) => ({ depth, pieces: piecesOf(lines.join("\n").replace(/^\n+|\s+$/g, "")) }))
    .filter(({ pieces }) => pieces.length > 0);
}
