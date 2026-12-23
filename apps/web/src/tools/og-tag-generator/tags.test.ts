import { describe, expect, it } from "vitest";
import { buildOgTags } from "@/tools/og-tag-generator/tags";

const empty = { title: "", description: "", url: "", image: "", type: "", twitterCard: "", twitterSite: "" };

describe("buildOgTags", () => {
  it("escapes the title in both tags that carry it", () => {
    const tags = buildOgTags({ ...empty, title: 'Say "hi" <b> R&D' });
    expect(tags).toContain('<meta property="og:title" content="Say &quot;hi&quot; &lt;b&gt; R&amp;D">');
    expect(tags).toContain('<meta name="twitter:title" content="Say &quot;hi&quot; &lt;b&gt; R&amp;D">');
  });

  it("lets no field close its attribute", () => {
    const fields = Object.keys(empty).map((key) => [key, '"><i>&']);
    const values = buildOgTags(Object.fromEntries(fields)).match(/content=.*/g);
    expect(values).toHaveLength(10);
    expect(new Set(values)).toEqual(new Set(['content="&quot;&gt;&lt;i&gt;&amp;">']));
  });

  it("writes no tag for an empty field", () => {
    expect(buildOgTags({ ...empty, url: "https://example.com/?a=1&b=2" })).toBe(
      '<!-- Open Graph -->\n<meta property="og:url" content="https://example.com/?a=1&amp;b=2">\n\n<!-- Twitter Card -->',
    );
  });
});
