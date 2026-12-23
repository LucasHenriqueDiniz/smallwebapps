import { describe, expect, it } from "vitest";
import { convertHtml } from "@/tools/html-formatter/html";

describe("minify", () => {
  const minify = (html: string) => convertHtml(html, "minify", 2, 120);

  it("keeps the lines of a <pre>", async () => {
    expect(await minify("<div>\n  <pre>line one\nline two</pre>\n</div>")).toBe("<div><pre>line one\nline two</pre></div>");
  });

  it("does not comment out the script line after a // note", async () => {
    const script = "<script>\nvar a=1 // note\nvar b=2\n</script>";
    expect(await minify(`<p>x</p>\n${script}`)).toBe(`<p>x</p>${script}`);
  });
});

describe("format", () => {
  it("indents by the size it is given", async () => {
    expect(await convertHtml("<ul><li>One</li></ul>", "format", 4, 0)).toBe("<ul>\n    <li>One</li>\n</ul>");
  });
});
