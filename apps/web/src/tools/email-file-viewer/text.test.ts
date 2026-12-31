import { describe, expect, it } from "vitest";
import { headerLines, headerValue } from "./format";
import { pictureType } from "./inline";
import { isMessagePart, isPdf, runsAs, safeName, typeOfName } from "./names";
import { blocksOf, drawnText, MOST_LINES, MOST_LINKS, paperText, piecesOf } from "./text";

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

describe("a text too long to draw", () => {
  const long = "a\n>a\n".repeat(200_000);

  it("draws the start of it and says it was cut", () => {
    const drawn = drawnText(long);
    expect(drawn.isCut).toBe(true);
    expect(long.startsWith(drawn.text)).toBe(true);
    expect(drawn.text.split("\n")).toHaveLength(MOST_LINES);
    expect(blocksOf(drawn.text).length).toBeLessThanOrEqual(MOST_LINES);
  });

  it("counts every way a line can end", () => {
    for (const end of ["\r", "\r\n"]) expect(drawnText(`a${end}`.repeat(30_000)).text.split(end)).toHaveLength(MOST_LINES);
  });

  it("cuts one endless line too, and leaves an ordinary text whole", () => {
    expect(drawnText("x".repeat(5_000_000)).text.length).toBeLessThan(3_000_000);
    expect(drawnText("Yes.\r\n> Shall we?")).toEqual({ text: "Yes.\r\n> Shall we?", isCut: false });
    expect(drawnText("a\n".repeat(MOST_LINES - 1) + "a").isCut).toBe(false);
  });

  it("stops making links after a while, losing no words", () => {
    const line = "a@b.co ".repeat(140_000);
    const pieces = blocksOf(line).flatMap(({ pieces }) => pieces);
    expect(pieces.filter(({ href }) => href)).toHaveLength(MOST_LINKS);
    expect(pieces.map(({ text }) => text).join("")).toBe(line.trimEnd());
    const quoted = blocksOf("a@b.co\n> a@b.co\n".repeat(5_000)).flatMap(({ pieces }) => pieces);
    expect(quoted.filter(({ href }) => href)).toHaveLength(MOST_LINKS);
  });

  it("says on paper that the text goes on", () => {
    expect(paperText(long)).toMatch(/The text goes on/);
    expect(paperText("short")).toBe("short");
  });
});

describe("what an attachment is", () => {
  const of = (name: string, type: string) => ({ name, type, size: 1, read: () => new Uint8Array(1) });

  it.each([
    ["invoice.pdf.exe", "application/pdf", "exe"],
    ["setup.exe", "image/png", "exe"],
    ["SETUP.ScR", "image/jpeg", "scr"],
    ["mail.js", "message/rfc822", "js"],
    ["sheet.xlsm", "application/pdf", "xlsm"],
  ])("goes by the ending of %s, which runs, not by %s", (name, type, ending) => {
    const part = of(name, type);
    expect(runsAs(name)).toBe(ending);
    expect([pictureType(part), isPdf(part), isMessagePart(part)]).toEqual([undefined, false, false]);
  });

  it("believes a known ending over what was declared", () => {
    expect(pictureType(of("a.jpg", "image/png"))).toBe("image/jpeg");
    expect(isPdf(of("notes.txt", "application/pdf"))).toBe(false);
    expect(isMessagePart(of("photo.png", "message/rfc822"))).toBe(false);
    expect(runsAs("report.pdf")).toBe("");
  });

  it("takes what was declared when the ending says nothing", () => {
    expect(isPdf(of("report", "application/pdf"))).toBe(true);
    expect(pictureType(of("logo.png@01D9", "image/png"))).toBe("image/png");
    expect(pictureType(of("image.dat", "image/png"))).toBe("image/png");
    expect(isMessagePart(of("ATT00001.dat", "message/rfc822"))).toBe(true);
    expect(isMessagePart(of("forwarded", "application/ms-tnef"))).toBe(true);
  });
});
