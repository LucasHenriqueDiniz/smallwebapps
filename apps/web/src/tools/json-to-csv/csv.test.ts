import { describe, expect, it } from "vitest";
import { parseCsv } from "@/lib/csv";
import { jsonToCsv } from "@/tools/json-to-csv/csv";

describe("jsonToCsv", () => {
  it("writes an object and an array as JSON text, quoted as CSV", () => {
    const json = '[{"addr":{"city":"POA"},"tags":["a","b"]}]';
    expect(jsonToCsv(json, ",", true).csv).toBe('addr,tags\n"{""city"":""POA""}","[""a"",""b""]"');
    expect(parseCsv(jsonToCsv(json, ";", false).csv, ";")).toEqual([['{"city":"POA"}', '["a","b"]']]);
  });

  it("writes plain values as they are, and null or a missing key as an empty cell", () => {
    expect(jsonToCsv('[{"a":1,"b":false,"c":null},{"a":"x, y","d":""}]', ",", true)).toEqual({
      csv: 'a,b,c,d\n1,false,,\n"x, y",,,',
      error: "",
      rows: 2,
    });
  });

  it("quotes a cell with a carriage return", () => {
    expect(jsonToCsv('[{"a":"x\\ry"}]', ",", false).csv).toBe('"x\ry"');
  });

  it("refuses what is not an array with something in it", () => {
    expect(jsonToCsv('{"a":1}', ",", true).error).toBe("Input must be a JSON array of objects.");
    expect(jsonToCsv("[]", ",", true).error).toBe("Array is empty.");
    expect(jsonToCsv("[{]", ",", true)).toMatchObject({ csv: "", rows: 0, error: expect.stringMatching(/JSON/) });
  });

  it("says which item is not an object", () => {
    expect(jsonToCsv('[{"a":1},null]', ",", true).error).toBe("Input must be a JSON array of objects. Item 2 is null.");
    expect(jsonToCsv("[1,2]", ",", true).error).toBe("Input must be a JSON array of objects. Item 1 is 1.");
  });

  it("keeps every digit of a long number, also inside a nested value", () => {
    expect(jsonToCsv('[{"id":12345678901234567890,"ref":{"n":[9007199254740993]}}]', ";", false).csv).toBe(
      '12345678901234567890;"{""n"":[9007199254740993]}"',
    );
  });
});
