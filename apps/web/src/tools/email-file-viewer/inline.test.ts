import { describe, expect, it } from "vitest";
import { dataAddress, inliner, picturesOf, splitParts } from "./inline";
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

describe("a picture the body names over and over", () => {
  const address = "data:image/png;base64,AQI=";

  it("is read and written out once", () => {
    let reads = 0;
    const twice: Part = { ...part("a.png", "<a>"), read: () => { reads++; return Uint8Array.from([1, 2]); } };
    const pictures = inliner(picturesOf([twice]));
    for (let n = 0; n < 1000; n++) expect(pictures.address("a")).toBe(address);
    expect(reads).toBe(1);
  });

  it("stops being written into a body that would grow too long, and says which", () => {
    const pictures = inliner(picturesOf([part("a.png", "<a>"), part("b.png", "<b>")]), address.length * 3);
    expect([1, 2, 3, 4].map(() => pictures.address("a"))).toEqual([address, address, address, null]);
    expect(pictures.address("b")).toBeNull();
    expect([...pictures.left]).toEqual(["a", "b"]);
    expect(pictures.address("nobody")).toBeNull();
    expect(pictures.left.size).toBe(2);
  });

  it("is not even read when it could never fit", () => {
    const huge: Part = { ...part("a.png", "<a>"), size: 90_000_000, read: () => { throw new Error("read"); } };
    const pictures = inliner(picturesOf([huge]));
    expect(pictures.address("a")).toBeNull();
    expect([...pictures.left]).toEqual(["a"]);
  });

  it("is never a file that runs", () => {
    expect(picturesOf([part("setup.exe", "<a>")]).size).toBe(0);
  });
});
