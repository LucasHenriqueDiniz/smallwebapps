import { describe, expect, it } from "vitest";
import {
  formatSql,
  minifyCss,
  minifyHtml,
  parseUserAgent,
  sitemapXml,
} from "@/tools/simple-utilities/transforms";

describe("formatSql", () => {
  it("starts each clause on a line and indents conditions and lists", () => {
    expect(formatSql("select id, email from users where active = true and age > 18 order by id")).toBe(
      "select id,\n  email\nfrom users\nwhere active = true\n  and age > 18\norder by id",
    );
  });

  it("leaves string literals and quoted identifiers as they were typed", () => {
    expect(formatSql("select * from t where note = 'a,  b  and it''s from c'")).toBe(
      "select *\nfrom t\nwhere note = 'a,  b  and it''s from c'",
    );
    expect(formatSql('select "Order,  Set" from `from  x`')).toBe('select "Order,  Set"\nfrom `from  x`');
  });

  it("does not let a line comment swallow the query after it", () => {
    expect(formatSql("select id -- the key, and more\nfrom t")).toBe("select id -- the key, and more\nfrom t");
    expect(formatSql("-- all users\nselect id from t")).toBe("-- all users\nselect id\nfrom t");
  });

  it("keeps function arguments on one line", () => {
    expect(formatSql("select coalesce(a,b), c from t")).toBe("select coalesce(a, b),\n  c\nfrom t");
  });
});

describe("minifyCss", () => {
  it("removes comments and the space around punctuation", () => {
    expect(minifyCss("/* it's a button */\n.a , .b > .c {\n  color: white;\n  margin: 0 auto;\n}")).toBe(
      ".a,.b>.c{color:white;margin:0 auto;}",
    );
  });

  it("keeps a descendant pseudo-class apart from a compound one", () => {
    expect(minifyCss(".a :hover { color: red }")).toBe(".a :hover{color:red}");
    expect(minifyCss(".a:hover { color: red }")).toBe(".a:hover{color:red}");
  });

  it("leaves quoted strings alone", () => {
    expect(minifyCss('.a::after { content: "x  /* no */ ; y" ; }')).toBe('.a::after{content:"x  /* no */ ; y";}');
  });
});

describe("minifyHtml", () => {
  it("drops comments and the whitespace around block tags", () => {
    expect(minifyHtml("<!doctype html>\n<main>\n  <!-- intro -->\n  <h1>Hello</h1>\n  <b>x</b>\n</main>")).toBe(
      "<!doctype html><main><h1>Hello</h1><b>x</b></main>",
    );
  });

  it("keeps one space between inline tags, where it separates words", () => {
    expect(minifyHtml("<p><b>Hello</b>\n   <i>world</i></p>")).toBe("<p><b>Hello</b> <i>world</i></p>");
  });

  it("leaves pre, textarea, script and style contents alone", () => {
    const kept = "<pre>a    b\n  c</pre>";
    expect(minifyHtml(`<div>\n${kept}\n</div>`)).toContain(kept);
    expect(minifyHtml("<script>\n// note\nrun();\n</script>")).toBe("<script>\n// note\nrun();\n</script>");
  });
});

describe("sitemapXml", () => {
  it("escapes the characters XML reserves", () => {
    expect(sitemapXml(["https://example.com/?a=1&b='2'"])).toContain(
      "<loc>https://example.com/?a=1&amp;b=&apos;2&apos;</loc>",
    );
  });
});

describe("parseUserAgent", () => {
  it("reads an iPhone and an iPad as iOS, and a Mac as macOS", () => {
    const ios = (device: string) =>
      `Mozilla/5.0 (${device}; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1`;
    expect(parseUserAgent(ios("iPhone"))).toContain("OS: iOS");
    expect(parseUserAgent(ios("iPad"))).toContain("OS: iOS");
    expect(
      parseUserAgent("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15"),
    ).toContain("OS: macOS");
  });
});
