import { describe, expect, it } from "vitest";
import { exactText, parseExactJson, stringifyExact } from "@/lib/exact-json";

const roundTrip = (json: string) => stringifyExact(parseExactJson(json));

describe("exact JSON", () => {
  it.each([
    "12345678901234567890",
    "-0.12345678901234567891",
    '{"id":9007199254740993,"list":[1e400,1e-400,2]}',
    '{"text":"12345678901234567890","quote":"a \\"12345678901234567890\\" b"}',
  ])("keeps %s as it was typed", (json) => {
    expect(roundTrip(json)).toBe(json);
  });

  it("leaves ordinary numbers to JSON.parse", () => {
    expect(parseExactJson('{"a":1.10,"b":1e3,"c":-5,"d":0.000000000000000001}')).toEqual({ a: 1.1, b: 1000, c: -5, d: 1e-18 });
  });

  it("gives a long number as plain text", () => {
    const [long, short, text] = parseExactJson('[12345678901234567890,7,"x"]') as unknown[];
    expect([exactText(long), exactText(short), exactText(text)]).toEqual(["12345678901234567890", "7", "x"]);
  });

  it("reports an error with the text the visitor typed", () => {
    expect(() => parseExactJson('{"id":12345678901234567890,}')).toThrow(/JSON/);
  });
});
