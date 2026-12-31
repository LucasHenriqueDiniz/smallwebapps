/** What the page says about the copy it made. */
import type { CutPage, Found } from "./words";

const MOST_SHOWN = 6;
/** Of the words left half covered: how many pages get a line, how many after them are named, and how many words of a page. */
const [MOST_PAGES, MORE_PAGES, MOST_NAMED] = [3, 3, 3];
const list = new Intl.ListFormat("en");

export const pagesSaid = (pages: readonly number[]) => `${pages.length === 1 ? "page" : "pages"} ${list.format(pages.map(String))}`;

export function checked(pages: number): string {
  if (pages === 1) return "Checked: the page is a picture now, with no text left in it.";
  return `Checked: ${pages === 2 ? "both" : `all ${pages}`} pages are pictures now, with no text left in them.`;
}

export const stillThere = (found: readonly Found[]) => ({
  shown: found.slice(0, MOST_SHOWN).map(({ term, pages }) => ({ text: `“${term}” is also on ${pagesSaid(pages)}, not covered.`, page: pages[0] })),
  more: Math.max(0, found.length - MOST_SHOWN),
});

function named(words: readonly string[]): string {
  const names = words.slice(0, MOST_NAMED).map((word) => `“${word}”`);
  const more = words.length - names.length;
  return list.format(more > 0 ? [...names, `${more} more ${more === 1 ? "word" : "words"}`] : names);
}

export function partly(cut: readonly CutPage[]) {
  const others = cut.slice(MOST_PAGES).map(({ page }) => page);
  const where = others.length > MORE_PAGES ? `${others.length} more pages` : pagesSaid(others);
  return {
    shown: cut.slice(0, MOST_PAGES).map(({ page, words }) => ({ text: `${named(words)} on page ${page} ${words.length === 1 ? "is" : "are"} only partly covered.`, page })),
    rest: others.length > 0 ? `Words on ${where} are only partly covered.` : "",
  };
}

export const bare = ({ page, boxes }: { page: number; boxes: number }) =>
  boxes === 1
    ? `A box on page ${page} has no words under it. Check that it is where you want it.`
    : `${boxes} boxes on page ${page} have no words under them. Check that they are where you want them.`;

export const unread = (blind: number) =>
  `${blind === 1 ? "One box has" : `${blind} boxes have`} no words under ${blind === 1 ? "it" : "them"} that can be read, as on a scan. The page cannot tell you where else those are: look yourself.`;
