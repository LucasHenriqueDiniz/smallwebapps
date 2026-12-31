/**
 * A stranger's HTML, made safe to look at. DOMPurify takes out what runs or sends;
 * this then decides what every picture, link and style may still name. The frame's
 * sandbox and policy stand behind both.
 */
import type { Body } from "./frame";
import { linkTarget, pictureSource, scrubCss } from "./safe";

export type Link = { text: string; address: string };
export type Cleaned = Body & {
  /** Pictures on the web, left out until asked for. */
  web: number;
  links: Link[];
  /** The pictures of the mail that show in the body, by content id. */
  shown: Set<string>;
  /** A guess at how tall the body is, since nothing can measure it from outside. */
  height: number;
};

const FORBIDDEN_TAGS = ["script", "noscript", "template", "form", "input", "button", "select", "textarea", "option", "base", "meta", "link", "iframe", "frame", "frameset", "object", "embed", "applet", "svg", "math", "audio", "video", "source", "picture", "track", "map", "area", "dialog", "portal"];
const FORBIDDEN_ATTRIBUTES = ["action", "formaction", "ping", "srcdoc", "target", "autofocus", "contenteditable", "popover"];
const SOURCES = ["src", "srcset", "background", "poster", "lowsrc", "dynsrc", "xlink:href", "href"];
/** Written into the mail as something nobody sees. A stylesheet that hides it is not looked into. */
function isHidden(element: Element, known: Map<Element, boolean>): boolean {
  let answer = known.get(element);
  if (answer === undefined) {
    const { display, visibility } = (element as HTMLElement).style;
    answer = element.hasAttribute("hidden") || display === "none" || visibility === "hidden" || Boolean(element.parentElement && isHidden(element.parentElement, known));
    known.set(element, answer);
  }
  return answer;
}

/** Enough of a link's words to know it by. A link may hold the whole mail. */
const LINK_WORDS = 200;
function wordsOf(element: Element): string {
  const words = (element.textContent ?? "").slice(0, LINK_WORDS * 4).replace(/\s+/g, " ").trim();
  return words.length > LINK_WORDS ? `${words.slice(0, LINK_WORDS)}…` : words;
}

const HEIGHT = { least: 200, most: 620, lettersPerLine: 70, line: 24, picture: 160 };

/** `inline` answers a content id with a data: address. */
export async function cleanHtml(html: string, inline: (id: string) => string | null, loadWeb = false): Promise<Cleaned> {
  const { default: DOMPurify } = await import("dompurify");
  const safe = DOMPurify.sanitize(html, { WHOLE_DOCUMENT: true, USE_PROFILES: { html: true }, FORBID_TAGS: FORBIDDEN_TAGS, FORBID_ATTR: FORBIDDEN_ATTRIBUTES });
  // A parsed document fetches nothing and runs nothing.
  const page = new DOMParser().parseFromString(safe, "text/html");
  const links: Link[] = [];
  let web = 0;

  const shown = new Set<string>();
  const hidden = new Map<Element, boolean>();

  const picture = (value: string | null, element: Element): string | null => {
    const source = pictureSource(value);
    if (source.kind === "data") return source.url;
    if (source.kind === "cid") {
      const url = inline(source.id);
      if (url && !isHidden(element, hidden)) shown.add(source.id);
      return url;
    }
    if (source.kind === "none") return null;
    web++;
    return loadWeb ? source.url : null;
  };

  for (const element of page.querySelectorAll("*")) {
    const tag = element.localName;
    if (tag === "style") element.textContent = scrubCss(element.textContent ?? "");
    const style = element.getAttribute("style");
    if (style !== null) element.setAttribute("style", scrubCss(style));

    const href = tag === "a" ? linkTarget(element.getAttribute("href")) : null;
    const src = tag === "img" ? element.getAttribute("src") || element.getAttribute("srcset")?.trim().split(/\s+/)[0] || null : null;
    const background = element.getAttribute("background");
    SOURCES.forEach((name) => element.removeAttribute(name));

    // A tooltip is the one the browser shows for a link's real address, never the mail's words.
    element.removeAttribute("title");
    if (href) {
      Object.entries({ href, target: "_blank", rel: "noopener noreferrer", title: href }).forEach(([name, value]) => element.setAttribute(name, value));
      links.push({ text: wordsOf(element), address: href });
    }
    if (src) {
      const url = picture(src, element);
      if (url) element.setAttribute("src", url);
      else element.setAttribute("data-blocked", "");
    }
    if (background) {
      const url = picture(background, element);
      if (url) element.setAttribute("background", url);
    }
  }

  const words = page.body.textContent?.replace(/\s+/g, " ").length ?? 0;
  const guess = (words / HEIGHT.lettersPerLine + page.body.querySelectorAll("p, br, tr, li, div, h1, h2, h3").length * 0.6) * HEIGHT.line + page.images.length * HEIGHT.picture;
  return {
    styles: [...page.head.querySelectorAll("style")].map((style) => style.outerHTML).join(""),
    body: page.body.outerHTML,
    web,
    links,
    shown,
    height: Math.round(Math.min(HEIGHT.most, Math.max(HEIGHT.least, guess))),
  };
}
