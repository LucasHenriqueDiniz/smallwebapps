import { describe, expect, it } from "vitest";
import { detectDelimiter, parseCsv, toCsv } from "@/lib/csv";

describe("parseCsv", () => {
  it("keeps a delimiter, a line break and a doubled quote inside a quoted cell", () => {
    expect(parseCsv('name,note\n"Smith, John","He said ""hi"""\nAda,"two\nlines"')).toEqual([
      ["name", "note"],
      ["Smith, John", 'He said "hi"'],
      ["Ada", "two\nlines"],
    ]);
  });

  it("reads CRLF files and drops blank lines, the last one included", () => {
    expect(parseCsv("a,b\r\n\r\n1,2\r\n")).toEqual([["a", "b"], ["1", "2"]]);
  });

  it("keeps empty cells, at the end of a row too", () => {
    expect(parseCsv("a,,c\n1,2,")).toEqual([["a", "", "c"], ["1", "2", ""]]);
    expect(parseCsv('"",x')).toEqual([["", "x"]]);
  });

  it("trims plain cells and not quoted ones, and trims nothing when told not to", () => {
    expect(parseCsv(' a , " b " ')).toEqual([["a", " b "]]);
    expect(parseCsv(" a ,b", ",", false)).toEqual([[" a ", "b"]]);
  });

  it("treats a quote that does not open a cell, or never closes, as text", () => {
    expect(parseCsv('5" pipe,3\nx,y')).toEqual([['5" pipe', "3"], ["x", "y"]]);
    expect(parseCsv('"open,3\nx,y')).toEqual([['"open', "3"], ["x", "y"]]);
  });

  it("splits on the delimiter it is given", () => {
    expect(parseCsv('a;"b;c";1,5', ";")).toEqual([["a", "b;c", "1,5"]]);
    expect(parseCsv("a\t\tb", "\t")).toEqual([["a", "", "b"]]);
  });
});

describe("toCsv", () => {
  it("quotes only the cells the delimiter would break, and reads back the same", () => {
    const rows = [["Smith, John", 'say "hi"', "two\nlines", "plain"]];
    expect(toCsv(rows)).toBe('"Smith, John","say ""hi""","two\nlines",plain');
    expect(parseCsv(toCsv(rows))).toEqual(rows);
    expect(toCsv([["a,b", "c;d"]], ";")).toBe('a,b;"c;d"');
  });
});

describe("detectDelimiter", () => {
  it("does not count delimiters inside quoted headers", () => {
    expect(detectDelimiter('"last, first, middle";age\n1;2')).toBe(";");
  });

  it("finds tabs, and falls back to a comma", () => {
    expect(detectDelimiter("a\tb\n1,2,3")).toBe("\t");
    expect(detectDelimiter("single")).toBe(",");
  });
});
