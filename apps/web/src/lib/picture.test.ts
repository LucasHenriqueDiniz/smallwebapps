import { describe, expect, it } from "vitest";
import { SAFE_AREA, sizeWithin } from "@/lib/picture";

describe("sizeWithin", () => {
  it("never goes over the area, which for a 48 MP photo rounding did", () => {
    for (const [width, height] of [[8064, 6048], [6048, 8064], [12000, 9000], [40000, 1000]]) {
      const size = sizeWithin({ width, height }, SAFE_AREA);
      expect(size.width * size.height).toBeLessThanOrEqual(SAFE_AREA);
      expect((size.width / size.height) / (width / height)).toBeCloseTo(1, 2);
    }
  });

  it("leaves a picture that fits as it is", () => {
    expect(sizeWithin({ width: 4032, height: 3024 }, SAFE_AREA)).toEqual({ width: 4032, height: 3024 });
    expect(sizeWithin({ width: 1, height: 9000 }, 100)).toEqual({ width: 1, height: 948 });
  });
});
