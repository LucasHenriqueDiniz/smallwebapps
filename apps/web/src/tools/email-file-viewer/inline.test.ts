import { describe, expect, it } from "vitest";
import { dataAddress, splitParts } from "./inline";
import type { Part } from "./model";

const part = (name: string, contentId?: string, type = "image/png"): Part => ({ name, type, size: 2, read: () => Uint8Array.from([1, 2]), contentId });

describe("pictures the body uses", () => {
  const parts = [part("logo.png", "<Logo@x>"), part("unused.png", "<other@x>"), part("doc.pdf", "<pdf@x>", "application/pdf"), part("plain.png")];

  it("shows in place what the body names, and lists the rest", () => {
    const { inBody, listed } = splitParts({ html: '<img src="cid:logo@x"><img src="cid:pdf@x">', parts });
    expect([...inBody.keys()]).toEqual(["logo@x"]);
    expect(listed.map(({ name }) => name)).toEqual(["unused.png", "doc.pdf", "plain.png"]);
  });

  it("lists everything of a mail without HTML", () => {
    expect(splitParts({ html: null, parts }).listed).toHaveLength(4);
  });

  it("writes a picture as a data address", () => {
    expect(dataAddress(part("a.png"))).toBe("data:image/png;base64,AQI=");
  });
});
