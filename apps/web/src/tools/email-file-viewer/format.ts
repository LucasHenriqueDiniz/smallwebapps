/** How dates and headers are written on the page. */
import type { Person } from "./model";

/** In the reader's own time zone. */
export const longDate = (at: number) => new Date(at).toLocaleString("en-US", { weekday: "short", year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** A block of headers as one line each, folded lines joined. */
export const headerLines = (block: string | undefined): string[] => (block ?? "").split(/\r?\n(?![ \t])/).map((line) => line.trim()).filter(Boolean);

export const headerValue = (lines: readonly string[], name: string): string => {
  const line = lines.find((each) => each.toLowerCase().startsWith(`${name.toLowerCase()}:`));
  return line ? line.slice(name.length + 1).replace(/\s+/g, " ").trim() : "";
};

export const personText = ({ name, address }: Person) => (name && address && name !== address ? `${name} <${address}>` : name || address);
