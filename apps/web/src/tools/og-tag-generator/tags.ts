import { escapeMarkup } from "@/lib/markup";

export type OgFields = {
  title: string;
  description: string;
  url: string;
  image: string;
  type: string;
  twitterCard: string;
  twitterSite: string;
};

/** The fields are plain text. An empty one gets no tag. */
export function buildOgTags(fields: OgFields): string {
  const { title, description, url, image, type, twitterCard, twitterSite } = fields;
  const lines: string[] = [];
  lines.push(`<!-- Open Graph -->`);
  if (title) lines.push(`<meta property="og:title" content="${escapeMarkup(title)}">`);
  if (description) lines.push(`<meta property="og:description" content="${escapeMarkup(description)}">`);
  if (url) lines.push(`<meta property="og:url" content="${escapeMarkup(url)}">`);
  if (image) lines.push(`<meta property="og:image" content="${escapeMarkup(image)}">`);
  if (type) lines.push(`<meta property="og:type" content="${escapeMarkup(type)}">`);
  lines.push(`\n<!-- Twitter Card -->`);
  if (twitterCard) lines.push(`<meta name="twitter:card" content="${escapeMarkup(twitterCard)}">`);
  if (twitterSite) lines.push(`<meta name="twitter:site" content="${escapeMarkup(twitterSite)}">`);
  if (title) lines.push(`<meta name="twitter:title" content="${escapeMarkup(title)}">`);
  if (description) lines.push(`<meta name="twitter:description" content="${escapeMarkup(description)}">`);
  if (image) lines.push(`<meta name="twitter:image" content="${escapeMarkup(image)}">`);
  return lines.join("\n");
}
