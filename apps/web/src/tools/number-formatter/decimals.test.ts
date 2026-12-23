import { describe, expect, it } from "vitest";
import { toDecimals, toEngineering } from "./decimals";

describe("toDecimals", () => {
  it.each([["2", 2], ["20", 20], ["101", 20], ["-1", 0], ["2.9", 2], ["", 0], ["1e999", 20]])("reads %j as %i", (typed, decimals) => {
    expect(toDecimals(typed)).toBe(decimals);
  });
});

describe("toEngineering", () => {
  it.each([[0, "0.00 × 10^0"], [1234567.89, "1.23 × 10^6"], [1000, "1.00 × 10^3"], [-0.05, "-50.00 × 10^-3"]])("writes %d as %s", (value, text) => {
    expect(toEngineering(value, 2)).toBe(text);
  });
});
