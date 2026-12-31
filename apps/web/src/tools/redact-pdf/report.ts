/** What the page says about the copy it made. */
import type { Why } from "./rebuild";
import type { Found } from "./words";

const MOST_SHOWN = 6;
const list = new Intl.ListFormat("en");

export const pagesSaid = (pages: readonly number[]) => `${pages.length === 1 ? "page" : "pages"} ${list.format(pages.map(String))}`;

export function checked(covered: number, pictured: number, pages: number): string {
  if (pictured === pages && covered < pages) return `Checked: ${pages === 2 ? "both" : `all ${pages}`} pages are pictures now, with no text left in them.`;
  if (covered === 1) return "Checked: the covered page has no text left in it.";
  return `Checked: the ${covered} covered pages have no text left in them.`;
}

const REASONS: Record<Why, [one: string, many: string]> = {
  annotations: ["it has form fields or comments", "they have form fields or comments"],
  layers: ["it has layers", "they have layers"],
  shared: ["it uses a picture or a page part that a covered page uses", "they use pictures or page parts that covered pages use"],
  unsafe: ["it could not be copied safely", "they could not be copied safely"],
};

/** Pages with no box that became pictures too, and why. */
export function alsoPictured(forced: readonly { page: number; why: Why }[]): string[] {
  return (Object.keys(REASONS) as Why[]).flatMap((why) => {
    const pages = forced.filter((one) => one.why === why).map(({ page }) => page);
    if (pages.length === 0) return [];
    return [`${pagesSaid(pages).replace(/^p/, "P")} also became ${pages.length === 1 ? "a picture" : "pictures"}, because ${REASONS[why][pages.length === 1 ? 0 : 1]}.`];
  });
}

export const stillThere = (found: readonly Found[]) => ({
  shown: found.slice(0, MOST_SHOWN).map(({ term, pages }) => ({ text: `“${term}” is also on ${pagesSaid(pages)}, not covered.`, page: pages[0] })),
  more: Math.max(0, found.length - MOST_SHOWN),
});

export const unread = (blind: number) =>
  `${blind === 1 ? "One box has" : `${blind} boxes have`} no words under ${blind === 1 ? "it" : "them"} that can be read, as on a scan. The page cannot tell you where else those are: look yourself.`;
