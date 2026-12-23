const PAGE_MARKER = /^--- Page \d+ ---$/gm;

/** The recognized text of each page as one document. Empty when no page has any. */
export function joinPages(pages: string[]): string {
  if (pages.every((page) => page === "")) return "";
  if (pages.length === 1) return pages[0];
  return pages.map((page, index) => `--- Page ${index + 1} ---\n${page}`).join("\n\n").trim();
}

/** Leaves out the page markers, which are not in the document. */
export function countWords(text: string): number {
  return text.replace(PAGE_MARKER, "").split(/\s+/).filter(Boolean).length;
}
