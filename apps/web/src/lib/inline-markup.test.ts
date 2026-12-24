import { describe, expect, it } from "vitest";
import { inlineMarkup, withoutMarkup } from "@/lib/inline-markup";

const TEXT = "Read `time`, then [the export guide](/guides/how-to/) or [Takeout](https://takeout.google.com/).";

describe("inlineMarkup", () => {
  it("turns the two marks into HTML, opening another site in a new tab", () => {
    expect(inlineMarkup(TEXT)).toBe(
      'Read <code>time</code>, then <a href="/guides/how-to/">the export guide</a> or ' +
        '<a href="https://takeout.google.com/" target="_blank" rel="noopener noreferrer">Takeout</a>.',
    );
  });

  it("escapes markup, and leaves a script address as plain text", () => {
    expect(inlineMarkup("<b>1 & 2</b>")).toBe("&lt;b&gt;1 &amp; 2&lt;/b&gt;");
    expect(inlineMarkup("[x](javascript:alert(1))")).toBe("[x](javascript:alert(1))");
  });
});

describe("withoutMarkup", () => {
  it("keeps the words and drops the marks", () => {
    expect(withoutMarkup(TEXT)).toBe("Read time, then the export guide or Takeout.");
  });
});
