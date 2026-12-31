import { describe, expect, it } from "vitest";
import { frameFor, leavesPhoto, onOutput, turn } from "./geometry";

const level = frameFor({ x: 500, y: 200 }, { x: 500, y: 600 }, 0, 0.8, 0.5);

describe("the crop from two marks", () => {
  it("is sized by the head and centred on it", () => {
    expect(level).toMatchObject({ cx: 500, height: 800, width: 640 });
    // 400 pixels of room, 35% of it above the head.
    expect(level.cy - level.height / 2).toBeCloseTo(200 - 140);
  });

  it("goes between the two marks when they are not one above the other", () => {
    expect(frameFor({ x: 480, y: 200 }, { x: 520, y: 600 }, 0, 1, 0.5).cx).toBeCloseTo(500);
  });

  it("stands a leaning head up once the photo is turned", () => {
    // A head leaning 10 degrees to the right of upright, on the screen.
    const lean = (10 * Math.PI) / 180;
    const top = { x: 500, y: 200 };
    const chin = { x: top.x - 400 * Math.sin(lean), y: top.y + 400 * Math.cos(lean) };
    const frame = frameFor(top, chin, -lean, 1, 0.6);
    const [a, b] = [onOutput(top, frame, 600, 600), onOutput(chin, frame, 600, 600)];
    expect(a.x).toBeCloseTo(300);
    expect(b.x).toBeCloseTo(300);
    expect(b.y - a.y).toBeCloseTo(360);
    expect(frame.height).toBeCloseTo(400 / 0.6);
  });

  it("maps the middle and the corners of the crop to those of the picture", () => {
    expect(onOutput({ x: level.cx, y: level.cy }, level, 80, 100)).toEqual({ x: 40, y: 50 });
    expect(onOutput({ x: level.cx - 320, y: level.cy - 400 }, level, 80, 100)).toEqual({ x: 0, y: 0 });
  });

  it("turns a point clockwise on the screen, where y grows downwards", () => {
    const { x, y } = turn({ x: 1, y: 0 }, Math.PI / 2);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(1);
  });
});

describe("a crop that leaves the photo", () => {
  it("is noticed on every side", () => {
    expect(leavesPhoto(level, 1000, 1000)).toBe(false);
    expect(leavesPhoto({ ...level, cx: 319 - 2 }, 1000, 1000)).toBe(true);
    expect(leavesPhoto({ ...level, cx: 1000 - 317 }, 1000, 1000)).toBe(true);
    expect(leavesPhoto({ ...level, cy: 397 }, 1000, 1000)).toBe(true);
    expect(leavesPhoto(level, 1000, 850)).toBe(true);
  });

  it("is noticed when only a turned corner is out", () => {
    const snug = { cx: 500, cy: 500, width: 998, height: 998, angle: 0 };
    expect(leavesPhoto(snug, 1000, 1000)).toBe(false);
    expect(leavesPhoto({ ...snug, angle: 0.1 }, 1000, 1000)).toBe(true);
  });
});
