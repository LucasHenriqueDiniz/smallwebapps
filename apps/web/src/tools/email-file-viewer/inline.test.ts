import { describe, expect, it } from "vitest";
import { dataAddress, splitParts } from "./inline";
import type { Part } from "./model";

const part = (name: string, contentId?: string, type = "image/png"): Part => ({ name, type, size: 2, read: () => Uint8Array.from([1, 2]), contentId });

describe("pictures the body uses", () => {
  const parts = [part("logo.png", "<Logo@x>"), part("unused.png", "<other@x>"), part("doc.pdf", "<pdf@x>", "application/pdf"), part("plain.png")];

  it("hides from the list only what the body really showed", () => {
    expect(splitParts(parts, new Set(["logo@x", "pdf@x"])).map(({ name }) => name)).toEqual(["unused.png", "doc.pdf", "plain.png"]);
    expect(splitParts(parts, new Set())).toHaveLength(4);
  });

  it("lists a second picture that borrows the name of one shown", () => {
    const twins = [part("logo.png", "<a@x>"), part("contract.png", "<a@x>")];
    expect(splitParts(twins, new Set(["a@x"])).map(({ name }) => name)).toEqual(["contract.png"]);
  });

  it("writes a picture as a data address", () => {
    expect(dataAddress(part("a.png"))).toBe("data:image/png;base64,AQI=");
  });
});
