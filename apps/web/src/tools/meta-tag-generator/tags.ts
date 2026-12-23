import { escapeMarkup } from "@/lib/markup";

export type MetaFields = {
  title: string;
  description: string;
  keywords: string;
  author: string;
  robots: string;
  canonical: string;
};

/** The fields are plain text. An empty one gets no tag. */
export function buildMetaTags(fields: MetaFields): string {
  const { title, description, keywords, author, robots, canonical } = fields;
  const lines: string[] = [];
  if (title) lines.push(`<title>${escapeMarkup(title)}</title>`);
  if (description) lines.push(`<meta name="description" content="${escapeMarkup(description)}">`);
  if (keywords) lines.push(`<meta name="keywords" content="${escapeMarkup(keywords)}">`);
  if (author) lines.push(`<meta name="author" content="${escapeMarkup(author)}">`);
  if (robots) lines.push(`<meta name="robots" content="${escapeMarkup(robots)}">`);
  if (canonical) lines.push(`<link rel="canonical" href="${escapeMarkup(canonical)}">`);
  return lines.join("\n");
}
