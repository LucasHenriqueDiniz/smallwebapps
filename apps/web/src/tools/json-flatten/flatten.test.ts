import { describe, expect, it } from "vitest";
import { flatten } from "@/tools/json-flatten/flatten";

describe("flatten", () => {
  it("keeps empty arrays and objects as values", () => {
    expect(flatten(JSON.parse('{"empty":[],"o":{},"n":1}'))).toEqual({ empty: [], o: {}, n: 1 });
    expect(flatten({ a: { b: [], c: [{}, 1] } })).toEqual({ "a.b": [], "a.c.0": {}, "a.c.1": 1 });
  });

  it("returns an empty document as it is", () => {
    expect(flatten([])).toEqual([]);
    expect(flatten({})).toEqual({});
  });

  it("writes one path per value, joined by the separator", () => {
    expect(flatten({ user: { tags: ["x", null], on: false } }, "_")).toEqual({
      user_tags_0: "x",
      user_tags_1: null,
      user_on: false,
    });
    expect(flatten(5)).toEqual({ "": 5 });
  });

  it("does not let the values under an empty key overwrite others", () => {
    expect(flatten({ "": { a: 1 }, a: 2 })).toEqual({ ".a": 1, a: 2 });
  });
});
