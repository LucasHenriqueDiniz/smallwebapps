/** What the page says about the copy it made. */
import type { Found } from "./words";

const MOST_SHOWN = 6;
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

export const unread = (blind: number) =>
  `${blind === 1 ? "One box has" : `${blind} boxes have`} no words under ${blind === 1 ? "it" : "them"} that can be read, as on a scan. The page cannot tell you where else those are: look yourself.`;
