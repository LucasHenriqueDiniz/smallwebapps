import { describe, expect, it } from "vitest";
import { placeWatermark } from "@/tools/pdf-watermark/placement";

const letter = { x: 0, y: 0, width: 612, height: 792 };
const text = { width: 300, height: 40 };

/** The middle of the text, found by walking from its start along its own axes. */
function centerOf({ x, y, rotation }: ReturnType<typeof placeWatermark>) {
  const along = (rotation * Math.PI) / 180;
  const up = along + Math.PI / 2;
  return {
    x: x + (Math.cos(along) * text.width + Math.cos(up) * text.height) / 2,
    y: y + (Math.sin(along) * text.width + Math.sin(up) * text.height) / 2,
  };
}

describe("placeWatermark", () => {
  it("leans the way the preview does", () => {
    expect(placeWatermark(letter, 0, text, 45).rotation).toBe(-45);
    expect(placeWatermark(letter, 90, text, 45).rotation).toBe(45);
  });

  it.each([
    ["an ordinary page", letter, 0],
    ["a page that starts elsewhere", { x: 1000, y: 1000, width: 612, height: 792 }, 0],
    ["a cropped page", { x: 100, y: 500, width: 200, height: 150 }, 0],
    ["a turned page", letter, 270],
  ])("centers the text on %s", (_case, box, pageRotation) => {
    for (const angle of [-90, 0, 45]) {
      const center = centerOf(placeWatermark(box, pageRotation, text, angle));
      expect(center.x).toBeCloseTo(box.x + box.width / 2);
      expect(center.y).toBeCloseTo(box.y + box.height / 2);
    }
  });
});
