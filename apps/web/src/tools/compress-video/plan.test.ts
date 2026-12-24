import { describe, expect, it, test } from "vitest";
import { longestFor, MB, nextRate, planFor, type Clip } from "./plan";

/** One minute from a phone, 130 MB. */
const PHONE: Clip = { bytes: 130 * MB, seconds: 60, width: 1920, height: 1080, frameRate: 30, videoRate: 17_000_000, audioRate: 190_000 };
const sizeOf = ({ videoRate, audioRate }: { videoRate: number; audioRate: number | null }, seconds: number) => ((videoRate + (audioRate ?? 0)) * seconds) / 8;

describe("planFor", () => {
  it.each([5, 10, 16, 20, 100])("stays under %i MB with room for the rest of the file", (size) => {
    const plan = planFor(PHONE, size * MB)!;
    expect(sizeOf(plan, PHONE.seconds)).toBeLessThan(size * MB * 0.97);
    expect(sizeOf(plan, PHONE.seconds)).toBeGreaterThan(size * MB * 0.85);
  });

  test("keeps the shape, in even numbers, upright videos too", () => {
    const { width, height } = planFor({ ...PHONE, width: 1080, height: 1920 }, 5 * MB)!;
    expect(width).toBeLessThan(1080);
    expect(height / width).toBeCloseTo(16 / 9, 1);
    expect([width % 2, height % 2]).toEqual([0, 0]);
  });

  test("a smaller file has a smaller picture, never a larger one", () => {
    const widths = [100, 20, 10, 5, 2, 1].map((size) => planFor(PHONE, size * MB)?.width ?? 0);
    expect(widths).toEqual([...widths].sort((a, b) => b - a));
    expect(widths[0]).toBe(1920);
  });

  test("never asks for more than the video had", () => {
    const plan = planFor({ ...PHONE, bytes: 8 * MB, videoRate: 900_000 }, 50 * MB)!;
    expect(plan).toMatchObject({ width: 1920, height: 1080, videoRate: 900_000, look: "same" });
  });

  test("brings 60 frames down to 30", () => {
    expect(planFor({ ...PHONE, frameRate: 60 }, 10 * MB)!.frameRate).toBe(30);
  });

  test("leaves out the sound of a silent video", () => {
    expect(planFor({ ...PHONE, audioRate: null }, 10 * MB)!.audioRate).toBeNull();
  });

  test("says no to a film in 10 MB, and how much of it would fit", () => {
    const film = { ...PHONE, seconds: 7200 };
    expect(planFor(film, 10 * MB)).toBeNull();
    const longest = longestFor(film, 10 * MB);
    expect(longest).toBeGreaterThan(120);
    expect(planFor({ ...film, seconds: longest }, 10 * MB)).not.toBeNull();
    expect(planFor({ ...film, seconds: longest + 2 }, 10 * MB)).toBeNull();
  });
});

describe("nextRate", () => {
  const plan = planFor(PHONE, 10 * MB)!;
  const written = (bytes: number, tries = 1) => nextRate(plan, { bytes, seconds: 60, target: 10 * MB, tries, sourceRate: PHONE.videoRate });

  test("goes down when the file came out over, by more than it was over", () => {
    expect(written(11 * MB)).toBeLessThan(plan.videoRate / 1.1);
    expect(written(10.01 * MB)).toBeLessThan(plan.videoRate * 0.93);
  });

  test("goes up when half the room was left, and stays when it is close", () => {
    expect(written(5 * MB)).toBeGreaterThan(plan.videoRate * 1.5);
    expect(written(9.4 * MB)).toBeNull();
  });

  test("gives up after three tries", () => {
    expect(written(11 * MB, 3)).toBeNull();
  });
});
