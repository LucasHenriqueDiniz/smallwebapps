import type { Message } from "./parse";

const HAS_ACCENTS = /[^\0-\x7f]/;
const known = new Map<string, string>();

/**
 * "voce" finds "você". Only in Latin and Greek letters: in Korean and Japanese what
 * would be dropped is part of the letter. Lengths stay the same, so a place in the
 * folded text is a place in the text.
 */
function foldLetter(letter: string): string {
  let plain = known.get(letter);
  if (plain === undefined) {
    const [base, ...marks] = Array.from(letter.normalize("NFD"));
    const isPlain = /[\p{Script=Latin}\p{Script=Greek}]/u.test(base) && marks.every((mark) => /\p{Diacritic}/u.test(mark));
    plain = (isPlain ? base : letter).toLowerCase();
    if (plain.length !== letter.length) plain = letter;
    known.set(letter, plain);
  }
  return plain;
}

export const folded = (text: string) => (HAS_ACCENTS.test(text) ? Array.from(text, foldLetter).join("") : text.toLowerCase());

export type Found = { index: number; at: number };

/** `texts` are the messages, folded once: a long chat takes too long to fold at every letter typed. */
export function find(texts: readonly string[], search: string): Found[] {
  const wanted = folded(search.trim());
  return texts.flatMap((text, index) => {
    const at = text.indexOf(wanted);
    return at < 0 ? [] : { index, at };
  });
}

export const foldAll = (messages: readonly Message[]) => messages.map(({ text }) => folded(text));
