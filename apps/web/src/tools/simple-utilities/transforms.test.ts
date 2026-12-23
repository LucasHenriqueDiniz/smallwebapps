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
    expect(minifyCss(`.a::after { content: '{ ; }  "' ; }`)).toBe(`.a::after{content:'{ ; }  "';}`);
  });

  it("leaves an unquoted url() alone, comment marks and all", () => {
    const url = "url(https://example.com/a/*/b.png?x=1;y=2)";
    expect(minifyCss(`.a { background: ${url} ; }\n.b { background: ${url} }`)).toBe(
      `.a{background:${url};}.b{background:${url}}`,
    );
    const data = "url( data:image/png;base64,iVBORw0KGgo= )";
    expect(minifyCss(`.a { background: ${data} , red }`)).toBe(`.a{background:${data},red}`);
  });

  it("does not take an escaped quote in a class name for the start of a string", () => {
    expect(minifyCss(`.content-\\[\\'\\'\\]:before { content: 'a  b' }`)).toBe(
      `.content-\\[\\'\\'\\]:before{content:'a  b'}`,
    );
  });

  it("keeps two values apart where only a comment separated them", () => {
    expect(minifyCss(".a { margin: 0/* x */auto/* y */; }")).toBe(".a{margin:0/**/auto;}");
    expect(minifyCss(".a /* x */ .b { top: 0 }")).toBe(".a .b{top:0}");
  });

  it("keeps the spaces of a media query's conditions", () => {
    expect(minifyCss("@media screen and (min-width: 600px) , print {\n  .a > .b { top: 0 }\n}")).toBe(
      "@media screen and (min-width:600px),print{.a>.b{top:0}}",
    );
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
    expect(minifyHtml("<textarea>\n a\n\n b</textarea>")).toBe("<textarea>\n a\n\n b</textarea>");
  });

  it("ends a script where the browser does, at the first closing tag", () => {
    const escaped = '<script>\nvar s = "<\\/script>  <!-- x -->"; // note\nrun();\n</script>';
    expect(minifyHtml(escaped)).toBe(escaped);
    expect(minifyHtml('<script>var s = "</script>  <p>  b  </p>')).toBe('<script>var s = "</script><p> b </p>');
  });

  it("does not take a custom element for a pre", () => {
    expect(minifyHtml("<pre-view>\n  <p>a</p>\n  <!-- x -->\n</pre-view> <pre>b\nc</pre>")).toBe(
      "<pre-view><p>a</p></pre-view><pre>b\nc</pre>",
    );
  });

  it("keeps conditional comments whole, for Outlook and old Internet Explorer", () => {
    const outlook = "<!--[if mso]>\n<table><tr><td>\n<![endif]-->";
    const others = "<!--[if !mso]><!--><p>a</p><!--<![endif]-->";
    expect(minifyHtml(`<div>${outlook}<!-- drop me -->${others}</div>`)).toBe(`<div>${outlook}${others}</div>`);
  });

  it("changes nothing inside an attribute value", () => {
    const input = `<input\n  value="a  b"\n  title='x >  <div> y'>`;
    expect(minifyHtml(input)).toBe(`<input value="a  b" title='x >  <div> y'>`);
    expect(minifyHtml('<button onclick="a() // note\nb()">x</button>')).toBe('<button onclick="a() // note\nb()">x</button>');
  });

  it("keeps the space between two words when the tag between them takes no room", () => {
    expect(minifyHtml('<b>10</b>\n<meta itemprop="currency" content="USD">\n<b>USD</b>')).toBe(
      '<b>10</b> <meta itemprop="currency" content="USD"> <b>USD</b>',
    );
    expect(minifyHtml("<head>\n<meta charset=utf-8>\n<script>a</script>\n<title>x</title>\n</head>")).toBe(
      "<head><meta charset=utf-8><script>a</script><title>x</title></head>",
    );
  });

  it("does not turn a no-break space into one that can break or collapse", () => {
    expect(minifyHtml("<p>10\u00a0 km\u00a0</p>")).toBe("<p>10\u00a0 km\u00a0</p>");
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
