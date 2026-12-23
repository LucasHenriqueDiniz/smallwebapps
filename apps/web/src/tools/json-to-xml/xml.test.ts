import { XMLParser, XMLValidator } from "fast-xml-parser";
import { describe, expect, it } from "vitest";
import { jsonToXml } from "@/tools/json-to-xml/xml";

const parser = new XMLParser({ parseTagValue: false, trimValues: false, ignoreDeclaration: true });

/** The document without its declaration, once a real parser has accepted it. */
function convert(json: string, rootName = "root"): string {
  const xml = jsonToXml(JSON.parse(json), rootName, "");
  expect(XMLValidator.validate(xml)).toBe(true);
  return xml.replace(/^<\?xml .*\?>\n/, "").replace(/\n(?=<)/g, "");
}

/** What a reader gets back from one string value. */
const readBack = (value: string) => parser.parse(jsonToXml({ a: value }, "root")).root.a;

describe("jsonToXml", () => {
  it("escapes values and turns a key with a space into a valid name", () => {
    expect(convert('{"name":"A & B <x>","first name":"x"}')).toBe(
      "<root><name>A &amp; B &lt;x&gt;</name><first_name>x</first_name></root>",
    );
  });

  it("gives a parser back the string that was in the JSON", () => {
    for (const value of ["A & B <x>", '"quoted" &amp;', "]]>", "two\nlines", "ação 😀"]) {
      expect(readBack(value)).toBe(value);
    }
    expect(jsonToXml("a\r\nb", "root")).toContain("a&#13;\nb");
  });

  it("makes a valid name out of any key", () => {
    expect(convert('{"1st":1,"-x":2,"@id":3,"a:b":4,"":5,"é":6,"a.b-c":7,"😀":8}')).toBe(
      "<root><_1st>1</_1st><_-x>2</_-x><_id>3</_id><a_b>4</a_b><_>5</_><é>6</é><a.b-c>7</a.b-c><__2>8</__2></root>",
    );
    expect(convert("1", "my root")).toBe("<my_root>1</my_root>");
    expect(convert("1", "")).toBe("<root>1</root>");
  });

  it("numbers the names that would repeat, and leaves the key that was already valid alone", () => {
    expect(convert('{"a b":1,"a-b":2,"a/b":3,"a_b":4}')).toBe(
      "<root><a_b_2>1</a_b_2><a-b>2</a-b><a_b_3>3</a_b_3><a_b>4</a_b></root>",
    );
  });

  it("replaces the characters XML 1.0 has no way to write", () => {
    expect(readBack("a\u0000b\u001bc\ud800d\uffffe\tf")).toBe("a\ufffdb\ufffdc\ufffdd\ufffde\tf");
  });

  it("repeats the key for an array, and names the items of one that has no key", () => {
    expect(convert('{"tag":["x","y"],"none":[]}')).toBe("<root><tag>x</tag><tag>y</tag></root>");
    expect(convert("[1,2]")).toBe("<root><item>1</item><item>2</item></root>");
    expect(convert('{"row":[[1,2],[3]]}')).toBe(
      "<root><row><item>1</item><item>2</item></row><row><item>3</item></row></root>",
    );
  });

  it("writes null and an empty object as an empty element", () => {
    expect(convert('{"a":null,"b":{},"c":false}')).toBe("<root><a/><b/><c>false</c></root>");
  });

  it("indents by the string it is given", () => {
    expect(jsonToXml({ a: { b: 1 } }, "root", "    ")).toBe(
      '<?xml version="1.0" encoding="UTF-8"?>\n<root>\n    <a>\n        <b>1</b>\n    </a>\n</root>',
    );
  });
});
