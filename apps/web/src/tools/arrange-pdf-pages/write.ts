/** Writing the arranged pages with qpdf, which moves them as they are: nothing is drawn again. */
import { INPUT, OUTPUT } from "@/lib/qpdf/run";
import type { Sheet } from "./pages";

/** A run of page numbers as qpdf reads them: `1-4,7,6`. */
export function ranges(pages: readonly number[]): string {
  const parts: string[] = [];
  for (let i = 0, j = 0; i < pages.length; i = j + 1) {
    for (j = i; pages[j + 1] === pages[j] + 1; j++);
    parts.push(j > i ? `${pages[i]}-${pages[j]}` : String(pages[i]));
  }
  return parts.join(",");
}

/** The pages of one file that follow each other go in one piece. */
function pieces(list: readonly Sheet[]): { source: number; pages: number[] }[] {
  const all: { source: number; pages: number[] }[] = [];
  for (const { source, page } of list) {
    const last = all[all.length - 1];
    if (last?.source === source) last.pages.push(page);
    else all.push({ source, pages: [page] });
  }
  return all;
}

/**
 * The files to hand to qpdf, by their number here, and what to tell it. The first
 * file opened that still has a page here is the base: its outline, its title and
 * its form stay. A page that was taken out leaves nothing of itself behind.
 */
export function writing(list: readonly Sheet[]) {
  const sources = [...new Set(list.map(({ source }) => source))].sort((a, b) => a - b);
  const file = (source: number) => INPUT(sources.indexOf(source));
  const turns = [1, 2, 3].flatMap((quarters) => {
    const places = list.flatMap(({ turn }, i) => (((turn % 4) + 4) % 4 === quarters ? [i + 1] : []));
    return places.length > 0 ? [`--rotate=+${quarters * 90}:${ranges(places)}`] : [];
  });
  const args = [INPUT(0), "--pages", ...pieces(list).flatMap(({ source, pages }) => [file(source), ranges(pages)]), "--", ...turns, OUTPUT];
  return { sources, args };
}

export function arrangedName(list: readonly Sheet[], names: ReadonlyMap<number, string>): string {
  const sources = new Set(list.map(({ source }) => source));
  if (sources.size > 1) return "joined.pdf";
  const [only] = sources;
  return `${names.get(only)?.replace(/\.pdf$/i, "") || "document"}-arranged.pdf`;
}
