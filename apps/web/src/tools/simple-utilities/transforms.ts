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

const CSS_STRING = `"(?:[^"\\\\]|\\\\[\\s\\S])*"|'(?:[^'\\\\]|\\\\[\\s\\S])*'`;

/**
 * Quoted strings pass through. The space before a colon stays, because
 * `.a :hover` and `.a:hover` select different elements.
 */
export function minifyCss(input: string): string {
  return input
    .replace(new RegExp(`(${CSS_STRING})|/\\*[\\s\\S]*?\\*/`, "g"), (_, string?: string) => string ?? "")
    .split(new RegExp(`(${CSS_STRING})`))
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

const HTML_VERBATIM = "(<(pre|textarea|script|style)\\b[\\s\\S]*?<\\/\\2\\s*>)";

// Whitespace next to one of these never shows. Next to any other tag it is the
// space between two words.
const BLOCK_TAGS = new Set(
  (
    "address article aside blockquote body br caption col colgroup dd details dialog div dl dt fieldset " +
    "figcaption figure footer form h1 h2 h3 h4 h5 h6 head header hgroup hr html legend li link main menu " +
    "meta nav ol optgroup option p script section source style summary table tbody td template tfoot th " +
    "thead title tr track ul"
  ).split(" "),
);

export function minifyHtml(input: string): string {
  return input
    .replace(new RegExp(`${HTML_VERBATIM}|<!--[\\s\\S]*?-->`, "gi"), (_, verbatim?: string) => verbatim ?? "")
    .split(new RegExp(HTML_VERBATIM, "i"))
    .map((part, index) => {
      if (index % 3 === 1) return part;
      if (index % 3 === 2) return ""; // the tag name the backreference captured
      return part
        .replace(/\s+/g, " ")
        .replace(
          /(<\/?([a-z!][\w-]*)[^>]*>) (?=<\/?([a-z][\w-]*))/gi,
          (match, tag: string, left: string, right: string) =>
            BLOCK_TAGS.has(left.toLowerCase()) || BLOCK_TAGS.has(right.toLowerCase()) ? tag : match,
        );
    })
    .join("")
    .trim();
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
