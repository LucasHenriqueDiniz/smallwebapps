import { describe, expect, it } from "vitest";
import { DOCUMENTS } from "./documents";
import { outputFor, tooSmall } from "./output";

const frame = (height: number) => ({ cx: 0, cy: 0, width: height * 0.75, height, angle: 0 });
const doc = (id: string) => DOCUMENTS.find((one) => one.id === id)!;
const warning = (id: string, height: number) => tooSmall(doc(id), frame(height), outputFor(doc(id), frame(height)));

describe("too few pixels", () => {
  it("says the dpi the photo really has", () => {
    // 300 pixels over 2 inches.
    expect(warning("us", 300)).toContain("150 dpi at this size and a print needs 300");
    expect(warning("us", 600)).toBeNull();
    expect(warning("nl", 531)).toContain("needs 400");
  });

  it("goes by pixels for a file taken online", () => {
    expect(warning("nz", 800)).toContain("800 pixels of height here and 1200 are asked");
    expect(warning("in", 810)).toBeNull();
  });

  it("never writes a New Zealand photo outside what they take", () => {
    for (const height of [400, 1201, 2003, 9000]) {
      const { width, height: high } = outputFor(doc("nz"), frame(height));
      expect(width * 4).toBe(high * 3);
      expect(width).toBeGreaterThanOrEqual(900);
      expect(high).toBeLessThanOrEqual(3200);
    }
  });
});
