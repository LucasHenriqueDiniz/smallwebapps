import { describe, expect, it } from "vitest";
import { findMatches } from "@/tools/regex-tester/matches";

const indexes = (pattern: string, flags: string, text: string) =>
  findMatches(pattern, flags, text).map(({ index }) => index);

describe("findMatches", () => {
  it("ends on patterns that match the empty string", () => {
    expect(indexes("a*", "g", "bab")).toEqual([0, 1, 2, 3]);
    expect(indexes("^", "gm", "a\nb")).toEqual([0, 2]);
    expect(indexes("\\b", "g", "hi")).toEqual([0, 2]);
  });

  it("returns every match with g and only the first without it", () => {
    expect(indexes("o", "g", "foo boo")).toEqual([1, 2, 5, 6]);
    expect(indexes("o", "", "foo boo")).toEqual([1]);
    expect(indexes("x", "", "foo boo")).toEqual([]);
  });

  it("lists capture groups and keeps the other flags", () => {
    expect(findMatches("(F)(o+)", "gi", "foo")).toEqual([{ match: "foo", index: 0, groups: ["f", "oo"] }]);
  });

  it("throws on an invalid pattern, which the page shows as the error", () => {
    expect(() => findMatches("(", "g", "x")).toThrow(SyntaxError);
  });
});
