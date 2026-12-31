import { describe, expect, it } from "vitest";
import { readRtf, rtfFromCompressed } from "./rtf";

describe("RTF", () => {
  it("gives back the HTML it carries, without the RTF around it", () => {
    const rtf = "{\\rtf1\\ansi\\ansicpg1252\\fromhtml1 \\deff0{\\fonttbl{\\f0\\fswiss Arial;}{\\f1\\fnil\\fcharset204 Arial CYR;}}{\\colortbl\\red0;}\r\n{\\*\\generator x;}{\\*\\htmltag19 <html>}\r\n{\\*\\htmltag34 <body>}\\htmlrtf {\\f0 \\htmlrtf0 {\\*\\htmltag64 <p>}A \\{b\\} \\\\ \\u8364?{\\f1 \\'cf\\'f0}\\htmlrtf\\par}\\htmlrtf0{\\*\\htmltag72 </p>}{\\*\\htmltag58 </body>}}";
    expect(readRtf(rtf)).toEqual({ html: "<html><body><p>A {b} \\ €Пр</p></body>", text: null });
  });

  it("joins the two bytes of a Japanese letter and pairs of UTF-16", () => {
    expect(readRtf("{\\rtf1\\ansicpg932 \\'93\\'fa\\uc0\\u-10179\\u-8704 !}").text).toBe("日😀!");
  });

  it("returns null for what is not compressed RTF", () => {
    expect(rtfFromCompressed(new Uint8Array(40))).toBeNull();
    expect(rtfFromCompressed(undefined)).toBeNull();
  });

  it("opens the compressed form of the standard (MS-OXRTFCP 3.1)", () => {
    const compressed = Uint8Array.from(Buffer.from("2d0000002b0000004c5a4675f1c5c7a703000a007263706731323542320af32068656c090020627705b06c647d0a800fa0", "hex"));
    expect(rtfFromCompressed(compressed)?.text).toBe("hello world");
  });

  it.each([
    ["claims a huge compressed size", 0x7ffffff0, 0x7ffffff0],
    ["claims a huge size once opened", 12, 0x7ffffff0],
  ])("does not work for long on sixteen bytes that %s", (_, packed, raw) => {
    const header = Buffer.alloc(16);
    header.writeUInt32LE(packed, 0);
    header.writeUInt32LE(raw, 4);
    header.writeUInt32LE(0x75465a4c, 8);
    const started = performance.now();
    rtfFromCompressed(new Uint8Array(header));
    expect(performance.now() - started).toBeLessThan(500);
  });
});
