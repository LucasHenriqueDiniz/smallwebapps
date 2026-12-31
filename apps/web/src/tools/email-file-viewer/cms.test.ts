/** Broken envelopes must end, and fast. */
import { describe, expect, it } from "vitest";
import { openSealed } from "./cms";
import { der, locked, signed } from "./p7m-fixture";

describe("S/MIME envelope", () => {
  it("tells a locked one from a signed one", () => {
    expect(openSealed(locked())).toEqual({ isLocked: true });
    const opened = openSealed(signed(Buffer.from("inside")));
    expect(opened?.isLocked === false && Buffer.from(opened.content).toString()).toBe("inside");
  });

  it.each([
    ["a length cut off inside an open-ended value", [0x30, 0x80, 0x02, 0x84]],
    ["an open-ended value that never ends", [0x30, 0x80, 0x02, 0x01, 0x01]],
    ["a value that starts and stops", [0x30, 0x80, 0x30, 0x80]],
    ["a length of length with nothing after", [0x30, 0x84]],
    ["a length past the end", [0x30, 0x84, 0xff, 0xff, 0xff, 0xff]],
    ["a length of nine bytes", [0x30, 0x89, 1, 1, 1, 1, 1, 1, 1, 1, 1]],
    ["a single value with no end, which cannot be open-ended", [0x30, 0x80, 0x04, 0x80, 0x00, 0x00, 0x00, 0x00]],
  ])("turns down %s", (_, bytes) => {
    expect(openSealed(Uint8Array.from(bytes))).toBeNull();
  });

  it("stops counting a value made of a great many values", () => {
    const many = der(0x30, Buffer.alloc(2_000_000).fill(Buffer.from([0x05, 0x00])));
    const started = performance.now();
    expect(openSealed(many)).toBeNull();
    expect(performance.now() - started).toBeLessThan(1000);
  });
});
