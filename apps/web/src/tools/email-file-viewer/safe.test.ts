/** What a stranger's HTML may name. The walk over the HTML itself needs a browser. */
import { describe, expect, it } from "vitest";
import { frameDocument, policyOf } from "./frame";
import { linkTarget, namedContentIds, pictureSource, scrubCss } from "./safe";

describe("links", () => {
  it.each(["https://example.com/a?b=1", "HTTP://EXAMPLE.COM", "mailto:ana@example.com", "tel:+551190000000"])("keeps %s", (href) => {
    expect(linkTarget(href)).toBe(href);
  });

  it.each(["javascript:alert(1)", " java\tscript:alert(1)", "data:text/html,<script>", "vbscript:x", "file:///etc/passwd", "/apps/", "#top", "//evil.example", "cid:x", ""])("drops %j", (href) => {
    expect(linkTarget(href)).toBeNull();
  });
});

describe("pictures", () => {
  it("tells the ones in the mail from the ones on the web", () => {
    expect(pictureSource("cid:%3Clogo@x%3E")).toEqual({ kind: "cid", id: "<logo@x>" });
    expect(pictureSource("data:image/png;base64,AA==").kind).toBe("data");
    expect(pictureSource("https://t.example/p.gif")).toEqual({ kind: "web", url: "https://t.example/p.gif" });
    expect(pictureSource("//t.example/p.gif")).toEqual({ kind: "web", url: "https://t.example/p.gif" });
    expect(pictureSource("http://t.example/p.gif")).toEqual({ kind: "web", url: "https://t.example/p.gif" });
    for (const other of ["/favicon.svg", "x.png", "data:text/html,a", "javascript:x", null]) expect(pictureSource(other).kind).toBe("none");
  });

  it("knows which inline pictures a body asks for", () => {
    expect([...namedContentIds('<img src="cid:A@x"><td background=cid:b@y><div style="background:url(cid:c@z)">')]).toEqual(["a@x", "b@y", "c@z"]);
  });
});

describe("styles", () => {
  it.each([
    "a { background: url(https://t.example/a.gif) }",
    "a { background: URL ('https://t.example/a.gif') }",
    "a { background: u\\72l(https://t.example/a.gif) }",
    "a { background: \\75\\72\\6c(https://t.example/a.gif) }",
    "a { background: u\\rl(https://t.example/a.gif) }",
    "@import 'https://t.example/a.css';",
    "@\\69mport url(https://t.example/a.css);",
    "@font-face { font-family: x; src: url(https://t.example/f.woff) }",
    "a { background: image-set('https://t.example/a.gif' 1x) }",
    "a { width: expression(alert(1)); behavior: x; -moz-binding: x }",
    "@layer guard { a { color: red } }",
  ])("leaves nothing that fetches in %s", (css) => {
    expect(scrubCss(css)).not.toMatch(/url\s*\(|@import|@font-face|@layer|image-set\s*\(|expression\s*\(|behavior:|-moz-binding:/i);
  });

  it("cannot be used to end its own element", () => {
    expect(scrubCss("a::after { content: '\\3c /style>\\3c script>' }")).not.toContain("<");
  });

  it("keeps ordinary rules", () => {
    expect(scrubCss("p { color: #333; margin: 0 }")).toBe("p { color: #333; margin: 0 }");
  });
});

describe("the frame", () => {
  const document = frameDocument({ styles: "<style>p{}</style>", body: '<body bgcolor="#fff"><p>x</p></body>' }, { above: "<header>h</header>", title: "<t>" });

  it("lets nothing load but what came in the mail", () => {
    expect(document).toContain(`content="default-src 'none'; img-src data: blob:; style-src 'unsafe-inline'"`);
    expect(policyOf(true)).toBe("default-src 'none'; img-src data: blob: https:; style-src 'unsafe-inline'");
  });

  it("declares the policy and its guard before anything of the mail", () => {
    expect(document.indexOf("Content-Security-Policy")).toBeLessThan(document.indexOf("@layer guard"));
    expect(document.indexOf("@layer guard")).toBeLessThan(document.indexOf("<style>p{}"));
  });

  it("puts the print header inside the body, with the title escaped", () => {
    expect(document).toContain('<body bgcolor="#fff"><header>h</header><p>x</p>');
    expect(document).toContain("<title>&#60;t&#62;</title>");
  });
});
