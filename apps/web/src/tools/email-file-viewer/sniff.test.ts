import { describe, expect, it } from "vitest";
import { formatOf } from "./sniff";

const of = (content: string, name = "file") => formatOf(Buffer.from(content, "latin1"), name);

describe("formatOf", () => {
  it("goes by the first bytes, whatever the name says", () => {
    expect(of("\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1", "a.eml")).toBe("msg");
    expect(of("\x78\x9f\x3e\x22", "attachment.dat")).toBe("tnef");
    expect(of("\xef\xbb\xbfReceived: x\r\nSubject: y\r\n\r\nz", "a.msg")).toBe("eml");
    expect(of("From ana@example.com Wed Mar 4 2026\nSubject: y\n\nz", "a.eml")).toBe("eml");
  });

  it("does not take any text for mail", () => {
    expect(of("name: value\n\nbody", "notes.eml")).toBe("other");
    expect(of("Hello Ana,\nFrom: here\n", "a.eml")).toBe("other");
  });
});
