import { escapeMarkup } from "./markup";

const CODE = /`([^`]+)`/g;
const LINK = /\[([^\]]+)\]\((\/[^)\s]*|https:\/\/[^)\s]+)\)/g;

/** Text with `code` and [links](/path/) as HTML. Everything else is escaped. */
export function inlineMarkup(text: string): string {
  return escapeMarkup(text)
    .replace(CODE, "<code>$1</code>")
    .replace(LINK, (_, label: string, href: string) =>
      href.startsWith("/") ? `<a href="${href}">${label}</a>` : `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`,
    );
}

/** The same text with the marks taken off, for structured data. */
export const withoutMarkup = (text: string) => text.replace(CODE, "$1").replace(LINK, "$1");
