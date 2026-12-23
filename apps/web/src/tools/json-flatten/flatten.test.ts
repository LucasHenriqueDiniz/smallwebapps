import { describe, expect, it } from "vitest";
import { flatten, unflatten } from "@/tools/json-flatten/flatten";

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

describe("unflatten", () => {
  it.each([
    ["objects and arrays", { user: { tags: ["x", { deep: null }], on: false }, n: 1 }],
    ["empty values", { empty: [], o: {}, list: [[], {}] }],
    ["a document that is an array", [1, { a: 2 }]],
    ["keys that only look like indexes", { a: { "1": "x", "2": "y" }, b: { "0": 1, x: 2 } }],
  ])("rebuilds %s", (_case, value) => {
    expect(unflatten(flatten(value) as Record<string, unknown>)).toEqual(value);
  });

  it("rebuilds an array whose keys were sorted as text", () => {
    const letters = [..."abcdefghijkl"];
    const sorted = Object.entries(flatten({ l: letters }) as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : 1));
    expect(unflatten(Object.fromEntries(sorted))).toEqual({ l: letters });
  });

  it("treats the names of built-in properties as plain keys", () => {
    const flat = JSON.parse('{"__proto__.x":1,"constructor.name":"a"}');
    expect(JSON.stringify(unflatten(flat))).toBe('{"__proto__":{"x":1},"constructor":{"name":"a"}}');
    expect(({} as { x?: number }).x).toBeUndefined();
  });

  it("refuses two paths that cannot both be true", () => {
    expect(() => unflatten({ a: 1, "a.b": 2 })).toThrow('"a.b" needs "a" to hold other keys, but it already has a value.');
    expect(() => unflatten({ "a.b": 2, a: 1 })).toThrow('"a" already holds other keys');
  });
});
