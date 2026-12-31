import { describe, expect, it } from "vitest";
import { headerLines, headerValue } from "./format";
import { safeName, typeOfName, isMessagePart } from "./names";
import { blocksOf, piecesOf } from "./text";

describe("plain text", () => {
  it("makes addresses into links and leaves the punctuation out", () => {
    expect(piecesOf("See www.example.com/a, or (https://b.example/c). Write ana@example.com.").filter(({ href }) => href)).toEqual([
      { text: "www.example.com/a", href: "https://www.example.com/a" },
      { text: "https://b.example/c", href: "https://b.example/c" },
      { text: "ana@example.com", href: "mailto:ana@example.com" },
    ]);
    expect(piecesOf("javascript:alert(1) <b>").every(({ href }) => !href)).toBe(true);
  });

  it("keeps quotes apart by how deep they are", () => {
    expect(blocksOf("Yes.\r\n\r\n> Shall we?\n> > Where?\n").map(({ depth, pieces }) => [depth, pieces[0].text])).toEqual([[0, "Yes."], [1, "Shall we?"], [2, "Where?"]]);
  });
});

describe("text made to be slow", () => {
  it.each([
    ["letters and dots", "a.".repeat(100_000)],
    ["a long run of spaces", `a${" ".repeat(200_000)}b`],
    ["quote marks", ">".repeat(200_000)],
    ["quoted lines", "> a\n".repeat(50_000)],
    ["an address ending in dots", `http://a${".".repeat(200_000)}a`],
    ["www over and over", "www.".repeat(50_000)],
    ["blank lines and then spaces", `${"\n".repeat(100_000)}a${"\t".repeat(100_000)}b`],
  ])("is done in under a second for %s", (_, text) => {
    const started = performance.now();
    blocksOf(text);
    safeName(text, "f");
    expect(performance.now() - started).toBeLessThan(1000);
  });
});

describe("headers and names", () => {
  it("joins folded header lines", () => {
    const lines = headerLines("A: 1\r\n\t2\r\nDate: today\r\n\r\n");
    expect(lines).toEqual(["A: 1\r\n\t2", "Date: today"]);
    expect(headerValue(lines, "a")).toBe("1 2");
  });

  it("keeps a name a name", () => {
    expect(safeName(" ..\\x/y\u0000.txt ", "f")).toBe("_x_y_.txt");
    expect(safeName("\u202e", "f")).toBe("_");
    expect(safeName("", "f")).toBe("f");
    expect(safeName(`${"a".repeat(300)}.pdf`, "f")).toHaveLength(174);
    expect(typeOfName("A.PDF")).toBe("application/pdf");
    expect(isMessagePart({ name: "WINMAIL.DAT", type: "application/octet-stream" })).toBe(true);
    expect(isMessagePart({ name: "report.pdf", type: "application/pdf" })).toBe(false);
  });
});
