/** A plain text body cut into quoted blocks and links, to be drawn as text and never as markup. */
export type Piece = { text: string; href?: string };
export type Block = { depth: number; pieces: Piece[] };

const QUOTE = /^((?:\s?>)+)\s?/;
// Every part has a longest length, so a long run that is not an address is given up on quickly.
const LINK = /\b(https?:\/\/[^\s<>"'`]+|www\.[^\s<>"'`.]{1,63}\.[^\s<>"'`]{1,2000}|[\w.+-]{1,64}@[\w-]{1,63}(?:\.[\w-]{1,63}){1,8})/gi;
/** Punctuation that ends the sentence, not the address. */
const AFTER_LINK = new Set(".,;:!?)]}>");

/** More than any mail a person wrote, and each line may be an element of its own. */
export const MOST_LINES = 20_000;
const MOST_LETTERS = 2_000_000;
/** After these, an address is left as words. */
export const MOST_LINKS = 2_000;

/** As much of a text as is drawn. */
export function drawnText(text: string): { text: string; isCut: boolean } {
  const ends = /\r\n?|\n/g;
  let end = text.length;
  for (let line = 0, found = ends.exec(text); found; found = ends.exec(text)) {
    if (++line < MOST_LINES) continue;
    end = found.index;
    break;
  }
  end = Math.min(end, MOST_LETTERS);
  return { text: text.slice(0, end), isCut: end < text.length };
}

/** A printed text ends where the drawn one does, and says so on the paper. */
export function paperText(text: string): string {
  const drawn = drawnText(text);
  return drawn.isCut ? `${drawn.text}\n\n[The text goes on. Only the start of it is printed.]` : drawn.text;
}

/** Walked from the end by hand: a pattern anchored there would try every start. */
function withoutPunctuation(address: string): string {
  let end = address.length;
  while (end > 0 && AFTER_LINK.has(address[end - 1])) end--;
  return address.slice(0, end);
}

export function piecesOf(line: string, mostLinks = MOST_LINKS): Piece[] {
  const pieces: Piece[] = [];
  let done = 0;
  let links = 0;
  for (const match of line.matchAll(LINK)) {
    if (links++ === mostLinks) break;
    const found = withoutPunctuation(match[0]);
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
  let links = MOST_LINKS;
  return blocks
    .map(({ depth, lines }) => {
      const pieces = piecesOf(lines.join("\n").replace(/^\n+/, "").trimEnd(), links);
      links -= pieces.filter(({ href }) => href).length;
      return { depth, pieces };
    })
    .filter(({ pieces }) => pieces.length > 0);
}
