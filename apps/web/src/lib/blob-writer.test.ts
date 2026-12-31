import { describe, expect, it } from "vitest";
import { blobWriter } from "./blob-writer";

async function written(...chunks: [position: number, text: string][]) {
  const { writable, file } = blobWriter();
  const writer = writable.getWriter();
  for (const [position, text] of chunks) await writer.write({ position, data: new TextEncoder().encode(text) });
  await writer.close();
  return file("a.bin", "video/mp4");
}

describe("blobWriter", () => {
  it("joins pieces written one after the other", async () => {
    const file = await written([0, "abc"], [3, "def"]);
    expect([file.name, file.type, await file.text()]).toEqual(["a.bin", "video/mp4", "abcdef"]);
  });

  it("writes over what a format went back to fill in, across pieces and past the end", async () => {
    expect(await (await written([0, "abc"], [3, "def"], [2, "XY"])).text()).toBe("abXYef");
    expect(await (await written([0, "abc"], [3, "def"], [0, "Z"])).text()).toBe("Zbcdef");
    expect(await (await written([0, "abcd"], [2, "1234"], [6, "!"])).text()).toBe("ab1234!");
  });

  it("fills a gap with zeros", async () => {
    expect(await (await written([0, "a"], [3, "b"])).text()).toBe("a\0\0b");
  });
});
