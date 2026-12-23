import { describe, expect, it } from "vitest";
import { readJson } from "@/tools/json-formatter/json";

describe("readJson", () => {
  it("does not change a digit of a number", () => {
    expect(readJson('{"id":12345678901234567890,"p":0.1234567890123456789,"q":1.10,"e":1E400,"z":-0}', 0).output).toBe(
      '{"id":12345678901234567890,"p":0.1234567890123456789,"q":1.10,"e":1E400,"z":-0}',
    );
    expect(readJson("12345678901234567890", 2)).toEqual({
      error: "",
      output: "12345678901234567890",
      summary: ["Top-level type: number", "Value: 12345678901234567890"],
    });
  });

  it("keeps the order of the keys, repeated ones and escapes", () => {
    const json = '{"b":1,"10":2,"2":3,"b":4,"s":"\\u00e9\\/\\n"}';
    expect(readJson(json, 0).output).toBe(json);
  });

  it("reports false, 0, null and an empty string as valid, with their output", () => {
    for (const [json, type] of [["false", "boolean"], ["0", "number"], ["null", "null"], ['""', "string"]]) {
      expect(readJson(` ${json}\n`, 2)).toEqual({
        error: "",
        output: json,
        summary: [`Top-level type: ${type}`, `Value: ${json}`],
      });
    }
  });

  it("lays the document out the way JSON.stringify does", () => {
    const value = { a: [1, [], {}, { b: "x: {y}, [z] \" \\" }], c: { d: null }, e: "" };
    for (const indent of [0, 2, 4]) {
      const expected = JSON.stringify(value, null, indent);
      expect(readJson(JSON.stringify(value), indent).output).toBe(expected);
      expect(readJson(JSON.stringify(value, null, "\t"), indent).output).toBe(expected);
    }
  });

  it("refuses what is not JSON, and gives no output for it", () => {
    for (const json of ["", "{a:1}", "[1,]", "01", "+1", "1.", "NaN", "'x'", '{"a":1} x', '{"a":1,}', "[1] // x", '"a\nb"']) {
      expect(readJson(json, 2)).toMatchObject({ error: expect.stringMatching(/./), output: "", summary: [] });
    }
  });
});
