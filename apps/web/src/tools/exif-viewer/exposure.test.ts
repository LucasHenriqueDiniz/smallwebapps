import { describe, expect, it } from "vitest";
import { formatExposure } from "./exposure";

describe("formatExposure", () => {
  it.each([
    [30, "30s"],
    [2.5, "2.5s"],
    [2, "2s"],
    [0.6, "0.6s"],
    [1 / 3, "0.3s"],
  ])("shows a long exposure of %f in seconds", (seconds, shown) => {
    expect(formatExposure(seconds)).toBe(shown);
  });

  it.each([
    [1 / 4, "1/4s"],
    [1 / 125, "1/125s"],
    [0.000125, "1/8000s"],
  ])("keeps the fraction for a short exposure of %f", (seconds, shown) => {
    expect(formatExposure(seconds)).toBe(shown);
  });
});
