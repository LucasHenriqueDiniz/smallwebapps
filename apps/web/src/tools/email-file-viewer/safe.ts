/** The rules for what a stranger's HTML may name, apart from the page that applies them. */

const LINK = /^(https?:\/\/|mailto:|tel:)/i;

/** The address a link goes to, or null. Relative ones would resolve against this site. */
export function linkTarget(href: string | null): string | null {
  const trimmed = (href ?? "").replace(/[\u0000-\u0020\u007f]+/g, "");
  return LINK.test(trimmed) ? trimmed : null;
}

export type Picture = { kind: "data"; url: string } | { kind: "cid"; id: string } | { kind: "web"; url: string } | { kind: "none" };

export const contentIdKey = (id: string) => {
  const bare = id.trim().replace(/^<|>$/g, "");
  try {
    return decodeURIComponent(bare).toLowerCase();
  } catch {
    return bare.toLowerCase();
  }
};

/** Where a picture would come from. */
export function pictureSource(src: string | null): Picture {
  const value = (src ?? "").trim();
  if (/^data:image\//i.test(value)) return { kind: "data", url: value };
  if (/^cid:/i.test(value)) return { kind: "cid", id: contentIdKey(value.slice(4)) };
  if (/^(https?:)?\/\//i.test(value)) return { kind: "web", url: value.replace(/^(http:)?\/\//i, "https://") };
  return { kind: "none" };
}

/**
 * CSS with nothing left in it that fetches. Escapes are written out first, or
 * u\72l() would pass; what fetches is then renamed, which breaks it.
 */
export function scrubCss(css: string): string {
  return css
    .replace(/\\([0-9a-fA-F]{1,6})\s?/g, (_, hex: string) => String.fromCodePoint(Math.min(Number.parseInt(hex, 16), 0x10ffff)))
    .replace(/\\(?![\r\n])/g, "")
    .replace(/\/\*[\s\S]*?(\*\/|$)/g, " ")
    .replace(/(url|image-set|image|src|expression|cross-fade|element)\s*\(/gi, "blocked(")
    // "@page" too: the size of the paper is not the mail's to say.
    .replace(/@(import|font-face|layer|namespace|page)/gi, "@blocked")
    .replace(/(behavior|-moz-binding)\s*:/gi, "blocked:")
    // Nothing is pinned to the screen, where it could stand in front of anything. Only the
    // positions named here pass, so a variable cannot bring in another.
    .replace(/(?<![-\w])position\s*:(?!\s*(?:static|relative|absolute)(?![-\w]))[^;}!]*/gi, "position:static")
    // Or a "</style>" written as escapes would end the style and begin markup.
    .replace(/</g, "\\3c ");
}
