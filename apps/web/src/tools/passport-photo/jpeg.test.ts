import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { withDensity, withinSize } from "./jpeg";

/** A real JPEG, written by sharp: noise does not compress, so its size answers to the quality. */
const noise = (quality: number) =>
  sharp({ create: { width: 200, height: 200, channels: 3, background: "#888", noise: { type: "gaussian", mean: 128, sigma: 40 } } })
    .jpeg({ quality: Math.round(quality * 100) })
    .toBuffer()
    .then((data) => new Uint8Array(data));

describe("the resolution written in a JPEG", () => {
  it("is read back by another program, and the picture is the same", async () => {
    const plain = await noise(0.9);
    const marked = withDensity(plain, 400);
    expect((await sharp(marked).metadata()).density).toBe(400);
    expect(await sharp(marked).raw().toBuffer()).toEqual(await sharp(plain).raw().toBuffer());
  });

  it("sits in one JFIF header right after the start, in dots to the inch", async () => {
    const marked = withDensity(withDensity(await noise(0.5), 72), 300);
    expect([...marked.subarray(0, 18)]).toEqual([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 1, 1, 44, 1, 44]);
    expect(Buffer.from(marked).toString("latin1").split("JFIF").length).toBe(2);
  });

  it("is refused for what is not a JPEG", () => {
    expect(() => withDensity(new Uint8Array([0x89, 0x50]), 300)).toThrow("Not a JPEG");
  });
});

describe("a file under a limit", () => {
  /** A stand-in whose size follows the quality exactly, so what is chosen can be checked. */
  const fake = async (quality: number) => new Uint8Array(Math.round(quality * 1000));

  it("keeps the usual quality when it fits", async () => {
    expect((await withinSize(fake, 2000))!.length).toBe(920);
  });

  it("comes down until it fits, and no further than it has to", async () => {
    const size = (await withinSize(fake, 700))!.length;
    expect(size).toBeLessThanOrEqual(700);
    expect(size).toBeGreaterThan(680);
  });

  it("goes up when the file is under the least they take", async () => {
    expect((await withinSize(fake, 2000, 950))!.length).toBe(1000);
    expect((await withinSize(fake, 960, 950))!.length).toBe(920);
  });

  it("is nothing when even the worst quality is too large", async () => {
    expect(await withinSize(fake, 100)).toBeNull();
  });

  it("does it on real files", async () => {
    const usual = (await noise(0.92)).length;
    const file = await withinSize(noise, Math.round(usual / 2));
    expect(file!.length).toBeLessThanOrEqual(usual / 2);
    expect((await sharp(file!).metadata()).width).toBe(200);
  });
});
