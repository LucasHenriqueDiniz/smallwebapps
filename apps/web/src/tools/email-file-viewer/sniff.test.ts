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

  it("reads a large file that starts like a mailbox", () => {
    const one = `From ana@example.com Wed Mar 4 2026\nSubject: y\n\n${"z".repeat(300_000)}`;
    expect(of(one, "a.eml")).toBe("eml");
    // The second message sits wherever a piece might be cut in two.
    for (const at of [65_500, 65_536, 131_040, 200_000]) {
      const two = `${one.slice(0, at)}\n\nFrom b@example.com Wed Mar 4 2026\nSubject: z\n\n2`;
      expect(of(two, "Inbox")).toBe("mbox");
    }
  });
});
