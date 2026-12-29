import { describe, expect, it, test } from "vitest";
import { longestFor, MB, nextPlan, planFor, SOUND_RATES, type Clip, type Plan } from "./plan";

/** One minute from a phone, 130 MB. */
const PHONE: Clip = { bytes: 130 * MB, seconds: 60, width: 1920, height: 1080, frameRate: 30, videoRate: 17_000_000, sound: { rate: 190_123.4, canCopy: true, codec: "aac", writes: SOUND_RATES } };
const sizeOf = ({ videoRate, sound }: Plan, seconds: number) => ((videoRate + (sound?.rate ?? 0)) * seconds) / 8;

describe("planFor", () => {
  it.each([5, 10, 16, 20, 100])("stays under %i MB with room for the rest of the file", (size) => {
    const plan = planFor(PHONE, size * MB)!;
    expect(sizeOf(plan, PHONE.seconds)).toBeLessThan(size * MB * 0.97);
    expect(sizeOf(plan, PHONE.seconds)).toBeGreaterThan(size * MB * 0.85);
  });

  it.each([1.5, 5, 10, 16, 20, 33.3])("gives an encoder whole numbers, at %d MB", (size) => {
    const { videoRate, sound, width, height } = planFor(PHONE, size * MB)!;
    expect([videoRate, sound!.rate, width / 2, height / 2].every(Number.isInteger)).toBe(true);
  });

  test("keeps the shape, upright videos too", () => {
    const { width, height } = planFor({ ...PHONE, width: 1080, height: 1920 }, 5 * MB)!;
    expect(width).toBeLessThan(1080);
    expect(height / width).toBeCloseTo(16 / 9, 1);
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

  test("brings 60 frames down to 30, and leaves 25 alone", () => {
    expect(planFor({ ...PHONE, frameRate: 60 }, 10 * MB)!.frameRate).toBe(30);
    expect(planFor({ ...PHONE, frameRate: 25 }, 10 * MB)!.frameRate).toBe(25);
  });

  test("a size of nothing, or no number, has no plan", () => {
    expect([0, -5, NaN].map((size) => planFor(PHONE, size))).toEqual([null, null, null]);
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

describe("the sound", () => {
  const soundOf = (sound: Partial<NonNullable<Clip["sound"]>>, size = 10) => planFor({ ...PHONE, sound: { ...PHONE.sound!, ...sound } }, size * MB)!.sound;

  test("is written again in a rate the browser has", () => {
    expect(soundOf({})).toEqual({ rate: 128_000, isCopy: false });
    expect(soundOf({ writes: [96_000] }, 3)).toEqual({ rate: 96_000, isCopy: false });
  });

  test("goes in as it is when it is small already, or when the browser cannot write any", () => {
    expect(soundOf({ rate: 64_000.7 })).toEqual({ rate: 64_001, isCopy: true });
    expect(soundOf({ writes: [] })).toEqual({ rate: 190_123, isCopy: true });
  });

  test("is written again when an MP4 cannot take it", () => {
    expect(soundOf({ rate: 64_000, canCopy: false })).toEqual({ rate: 128_000, isCopy: false });
  });

  test("a silent video has none", () => {
    expect(planFor({ ...PHONE, sound: null }, 10 * MB)!.sound).toBeNull();
  });
});

describe("nextPlan", () => {
  const plan = planFor(PHONE, 10 * MB)!;
  const written = (bytes: number, more: { tries?: number; before?: number } = {}) => nextPlan(plan, { bytes, target: 10 * MB, tries: more.tries ?? 1, before: more.before ?? null, clip: PHONE });

  test("goes down when the file came out over, by more than it was over", () => {
    expect(written(11 * MB)!.videoRate).toBeLessThan(plan.videoRate / 1.1);
    expect(written(10.01 * MB)!.videoRate).toBeLessThan(plan.videoRate * 0.93);
    expect(written(11 * MB)!.width).toBe(plan.width);
  });

  test("shrinks the picture when a lower rate hardly changed the file", () => {
    expect(written(11.8 * MB, { tries: 2, before: 12 * MB })!.width).toBeLessThan(plan.width);
  });

  test("goes up when half the room was left, and stays when it is close", () => {
    expect(written(5 * MB)!.videoRate).toBeGreaterThan(plan.videoRate * 1.5);
    expect(written(9.4 * MB)).toBeNull();
  });

  test("gives up after four tries", () => {
    expect(written(11 * MB, { tries: 4 })).toBeNull();
  });
});
