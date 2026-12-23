import { describe, expect, it } from "vitest";
import { DEFAULT_OPTIONS, xmlToJson } from "@/tools/xml-to-json/convert";

const read = async (xml: string, parseNumbers = DEFAULT_OPTIONS.parseNumbers) =>
  JSON.parse(await xmlToJson(xml, { ...DEFAULT_OPTIONS, parseNumbers }));

describe("xmlToJson", () => {
  it("keeps every value as it is written unless numbers are asked for", async () => {
    expect(await read('<a n="007"><zip>01310</zip><price>44.90</price><on>true</on></a>')).toEqual({
      a: { "@_n": "007", zip: "01310", price: "44.90", on: "true" },
    });
  });

  it("parses only the numbers that lose nothing", async () => {
    const values = async (...texts: string[]) =>
      (await read(`<a>${texts.map((text) => `<v>${text}</v>`).join("")}</a>`, true)).a.v;

    expect(await values("44.95", "-3", "0", "0.5", "1.10")).toEqual([44.95, -3, 0, 0.5, 1.1]);
    const kept = [
      "01310", "007.5", "+5511987654321", "12E5", "0x1F",
      "12345678901234567890", "1234567890123456789012", "0.1234567890123456789",
    ];
    expect(await values(...kept)).toEqual(kept);
    expect(await read('<a zip="01310" n="3"/>', true)).toEqual({ a: { "@_zip": "01310", "@_n": 3 } });
  });

  it("reports malformed XML with its line instead of converting it", async () => {
    await expect(read("<a><b>x</a>")).rejects.toThrow(/^Line 1: Expected closing tag 'b'/);
    await expect(read("<a>\n  <b>\n</a>")).rejects.toThrow(/^Line 3: Expected closing tag 'b'/);
    await expect(read("<a>\n  R & D\n</a>")).rejects.toThrow(/^Line 2: char '&' is not expected/);
    await expect(read("<a>x")).rejects.toThrow(/^Line 1: Unclosed tag 'a'/);
    await expect(read("just text")).rejects.toThrow(/^Line 1: /);
  });

  it("refuses a second root or text after the root, self-closing or not", async () => {
    for (const xml of ["<a></a>\n<b></b>", "<a/>\n<b/>", "<a></a>\n<b/>", "<a/>\ntext"]) {
      await expect(read(xml)).rejects.toThrow(/^Line 2: /);
    }
  });

  it("accepts self-closing tags, comments, CDATA and a doctype", async () => {
    const xml = `<?xml version="1.0"?>\n<!DOCTYPE a>\n<!-- <x> -->\n<a><b/><c d="x/>y"/><e><![CDATA[<f/> & g]]></e></a>\n<!-- end -->`;
    expect(await read(xml)).toEqual({
      "?xml": { "@_version": "1.0" },
      a: { b: "", c: { "@_d": "x/>y" }, e: "<f/> & g" },
    });
  });

  it("accepts blank space above the declaration and still counts its lines", async () => {
    expect(await read('\n  <?xml version="1.0"?><a>1</a>')).toMatchObject({ a: "1" });
    await expect(read('\n\n<?xml version="1.0"?>\n<a><b></a>')).rejects.toThrow(/^Line 4: /);
  });

  it("names the tags left open", async () => {
    await expect(read("<a>\n<b>\n<c>")).rejects.toThrow(/^Tags left open: a, b, c\.$/);
  });

  it("decodes character references once", async () => {
    expect(await read('<a t="&#233;">caf&#233; &#x1F600; &amp;#233; &copy;</a>')).toEqual({
      a: { "@_t": "é", "#text": "café 😀 &#233; ©" },
    });
    expect(await read("<a><![CDATA[&#233;]]></a>")).toEqual({ a: "&#233;" });
  });
});
