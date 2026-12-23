import { describe, expect, it } from "vitest";
import { countWords, joinPages } from "@/tools/pdf-ocr/page-text";

describe("page text", () => {
  it("does not count the page markers as words", () => {
    const text = joinPages(["one two three", ""]);
    expect(text).toBe("--- Page 1 ---\none two three\n\n--- Page 2 ---");
    expect(countWords(text)).toBe(3);
  });

  it("is empty when no page has text", () => {
    expect(joinPages(["", ""])).toBe("");
    expect(countWords("")).toBe(0);
  });

  it("has no marker in a one-page document", () => {
    expect(joinPages(["a b"])).toBe("a b");
  });
});
