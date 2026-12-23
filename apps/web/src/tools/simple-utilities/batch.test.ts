import { describe, expect, it } from "vitest";
import { batchSize } from "./batch";

describe("batchSize", () => {
  it.each([["", 5], ["abc", 5], ["0", 5], ["-3", 5], ["1", 1], ["12", 12], ["1,000", 1000], ["10000000000", 1000]])("reads %j as %i", (typed, count) => {
    expect(batchSize(typed)).toBe(count);
  });
});
