import { describe, expect, it } from "vitest";
import { escapeMarkup } from "@/lib/markup";

describe("escapeMarkup", () => {
  it("escapes the four characters that end a text or an attribute, each one once", () => {
    expect(escapeMarkup(`<a href="x">R&D's &amp;</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;R&amp;D's &amp;amp;&lt;/a&gt;",
    );
  });
});
