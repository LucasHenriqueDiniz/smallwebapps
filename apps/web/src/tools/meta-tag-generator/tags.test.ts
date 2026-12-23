import { describe, expect, it } from "vitest";
import { buildMetaTags } from "@/tools/meta-tag-generator/tags";

const empty = { title: "", description: "", keywords: "", author: "", robots: "", canonical: "" };

describe("buildMetaTags", () => {
  it("escapes a title and a description with quotes and angle brackets", () => {
    expect(buildMetaTags({ ...empty, title: 'Say "hi" </title>', description: 'Say "hi" <b> R&D' })).toBe(
      '<title>Say &quot;hi&quot; &lt;/title&gt;</title>\n<meta name="description" content="Say &quot;hi&quot; &lt;b&gt; R&amp;D">',
    );
  });

  it("lets no field close its attribute or element", () => {
    const fields = Object.keys(empty).map((key) => [key, '"><i>&']);
    const lines = buildMetaTags(Object.fromEntries(fields)).split("\n");
    expect(lines).toHaveLength(6);
    for (const line of lines) expect(line).toContain("&quot;&gt;&lt;i&gt;&amp;");
  });

  it("writes no tag for an empty field", () => {
    expect(buildMetaTags({ ...empty, canonical: "https://example.com/?a=1&b=2" })).toBe(
      '<link rel="canonical" href="https://example.com/?a=1&amp;b=2">',
    );
  });
});
