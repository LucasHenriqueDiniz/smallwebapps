/**
 * The text transformations in `SimpleUtilityApp` whose result has to keep the
 * meaning of the input. Pure, so a wrong one fails a test instead of a paste.
 */

const CLAUSES =
  / ?\b(SELECT|FROM|WHERE|GROUP BY|ORDER BY|HAVING|LIMIT|OFFSET|INNER JOIN|LEFT JOIN|RIGHT JOIN|FULL JOIN|JOIN|VALUES|SET)\b/gi;

// String literals, quoted identifiers and comments. The capture group makes
// `split` return them at the odd indexes.
const SQL_VERBATIM = /('[^']*(?:''[^']*)*'|"[^"]*(?:""[^"]*)*"|`[^`]*`|--[^\r\n]*|\/\*[\s\S]*?\*\/)/;

/** Moves whitespace only. Commas inside parentheses stay on their line. */
export function formatSql(sql: string): string {
  let depth = 0;
  return sql
    .split(SQL_VERBATIM)
    .map((part, index, parts) => {
      // A line comment runs to the end of its line, so that line has to end.
      if (index % 2) return part.startsWith("--") ? `${part.trimEnd()}\n` : part;
      const formatted = part
        .replace(/\s+/g, " ")
        .replace(CLAUSES, "\n$1")
        .replace(/ ?\b(AND|OR)\b/gi, "\n  $1")
        .replace(/[()]|,\s*/g, (token) => {
          if (token === "(") depth++;
          else if (token === ")") depth = Math.max(0, depth - 1);
          else return depth ? ", " : ",\n  ";
          return token;
        });
      return parts[index - 1]?.startsWith("--") ? formatted.trimStart() : formatted;
    })
    .join("")
    .trim();
}

// What CSS reads as one token whatever is inside: a quoted string, an unquoted
// url() and an escaped character, such as the quotes in `.content-\[\'\'\]`.
const CSS_TOKEN =
  `"[^"\\\\]*(?:\\\\[\\s\\S][^"\\\\]*)*"|'[^'\\\\]*(?:\\\\[\\s\\S][^'\\\\]*)*'` +
  `|\\burl\\((?!\\s*["'])[^)\\\\]*(?:\\\\[\\s\\S][^)\\\\]*)*\\)|\\\\[\\s\\S]`;
const CSS_COMMENT = "/\\*[\\s\\S]*?\\*/";

/** Matches every part of a stylesheet that a whitespace change must not reach. */
export const CSS_VERBATIM = new RegExp(`${CSS_TOKEN}|${CSS_COMMENT}`, "gi");

const CSS_SEPARATOR = /[\s{}:;,>]/;

/**
 * Strings and URLs pass through. The space before a colon stays, because
 * `.a :hover` and `.a:hover` select different elements.
 */
export function minifyCss(input: string): string {
  return input
    .replace(CSS_VERBATIM, (token, at: number) => {
      if (!token.startsWith("/*")) return token;
      // A comment also keeps its neighbours apart: `0/**/auto` is not `0auto`.
      const before = input[at - 1] ?? " ";
      const after = input[at + token.length] ?? " ";
      return CSS_SEPARATOR.test(before) || CSS_SEPARATOR.test(after) ? "" : "/**/";
    })
    .split(new RegExp(`(${CSS_TOKEN})`, "i"))
    .map((part, index) =>
      index % 2
        ? part
        : part
            .replace(/\s+/g, " ")
            .replace(/ ?([{};,>]) ?/g, "$1")
            .replace(/: /g, ":"),
    )
    .join("")
    .trim();
}

// HTML's own whitespace. `\s` would also turn a no-break space into a plain one.
const HTML_SPACES = /[ \t\n\f\r]+/g;
const TAG_SPACES = /("[^"]*"|'[^']*')|[ \t\n\f\r]+/g;

// What HTML reads as one unit: an element whose content is not markup, a
// comment, or a tag along with its quoted attribute values.
const HTML_TOKEN =
  "<(?<raw>pre|textarea|script|style)(?=[\\s/>])[\\s\\S]*?(?:</\\k<raw>\\s*>|$)" +
  "|<!--(?:-?>|[\\s\\S]*?-->)" +
  `|<(?:/?[a-z]|!doctype)[^'">]*(?:(?:"[^"]*"|'[^']*')[^'">]*)*>`;

const HTML_VERBATIM = /^<(?:!--|(?:pre|textarea|script|style)[\s/>])/i;

// Outlook and old Internet Explorer read the markup inside these.
const CONDITIONAL_COMMENT = /^<!--\s*(?:\[if\b|<!\[endif\])/i;

// Whitespace next to one of these never shows. Next to any other tag it is the
// space between two words.
const BLOCK_TAGS = new Set(
  (
    "!doctype address article aside blockquote body br caption col colgroup dd details div dl dt fieldset " +
    "figcaption figure footer form h1 h2 h3 h4 h5 h6 head header hgroup hr html legend li main menu nav " +
    "ol optgroup option p pre section source summary table tbody td tfoot th thead title tr track ul"
  ).split(" "),
);

// These take no room on the page, so the space beside one separates whatever is
// on the other side of it.
const UNSEEN_TAGS = new Set("base link meta script style".split(" "));

/** Whether the first thing on the page in that direction is a block, or the end of the document. */
function isBesideBlock(parts: string[], index: number, step: 1 | -1): boolean {
  for (let at = index + step; at >= 0 && at < parts.length; at += step) {
    const tag = /^<\/?(!?[a-z][^\s/>]*)/i.exec(parts[at])?.[1].toLowerCase();
    if (tag && UNSEEN_TAGS.has(tag)) continue;
    if (tag) return BLOCK_TAGS.has(tag);
    if (/[^ \t\n\f\r]/.test(parts[at])) return false; // text, or a conditional comment
  }
  return true;
}

export function minifyHtml(input: string): string {
  const parts = input
    .replace(new RegExp(HTML_TOKEN, "gi"), (token) =>
      token.startsWith("<!--") && !CONDITIONAL_COMMENT.test(token) ? "" : token,
    )
    .split(new RegExp(`(${HTML_TOKEN})`, "i"))
    .filter((_, index) => index % 3 !== 2); // the tag name that \k<raw> captured

  return parts
    .map((part, index) => {
      if (index % 2) {
        return HTML_VERBATIM.test(part) ? part : part.replace(TAG_SPACES, (_, value?: string) => value ?? " ");
      }
      const text = part.replace(HTML_SPACES, " ");
      return text === " " && (isBesideBlock(parts, index, -1) || isBesideBlock(parts, index, 1)) ? "" : text;
    })
    .join("")
    .replace(/^ | $/g, "");
}

const XML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

export function sitemapXml(urls: string[]): string {
  const entries = urls.map((url) => {
    const escaped = url.replace(/[&<>"']/g, (char) => XML_ESCAPES[char]);
    return `  <url>\n    <loc>${escaped}</loc>\n  </url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>`;
}

export function parseUserAgent(ua: string): string {
  const browser = ua.includes("Edg/") ? "Microsoft Edge" : ua.includes("Chrome/") ? "Chrome" : ua.includes("Firefox/") ? "Firefox" : ua.includes("Safari/") ? "Safari" : "Unknown";
  // iOS first: an iPhone or iPad says "like Mac OS X".
  const os = /iPhone|iPad|iPod/.test(ua) ? "iOS" : ua.includes("Windows") ? "Windows" : ua.includes("Mac OS X") ? "macOS" : ua.includes("Android") ? "Android" : ua.includes("Linux") ? "Linux" : "Unknown";
  const engine = ua.includes("AppleWebKit") ? "WebKit/Blink" : ua.includes("Gecko/") ? "Gecko" : "Unknown";
  const device = /Mobile|Android|iPhone/.test(ua) ? "Mobile" : "Desktop";
  return `Browser: ${browser}\nOS: ${os}\nDevice: ${device}\nEngine: ${engine}\n\n${ua}`;
}
