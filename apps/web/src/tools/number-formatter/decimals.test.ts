import { describe, expect, it } from "vitest";
import { toDecimals } from "./decimals";

describe("toDecimals", () => {
  it.each([["2", 2], ["20", 20], ["101", 20], ["-1", 0], ["2.9", 2], ["", 0], ["1e999", 20]])("reads %j as %i", (typed, decimals) => {
    expect(toDecimals(typed)).toBe(decimals);
  });
});
