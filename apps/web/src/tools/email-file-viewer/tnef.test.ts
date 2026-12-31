/** winmail.dat written byte by byte, after MS-OXTNEF. */
import { describe, expect, it } from "vitest";
import { openMail } from "./open-mail";

const u16 = (value: number) => { const out = Buffer.alloc(2); out.writeUInt16LE(value); return out; };
const u32 = (value: number) => { const out = Buffer.alloc(4); out.writeUInt32LE(value >>> 0); return out; };
const pad = (data: Buffer) => Buffer.concat([data, Buffer.alloc((4 - (data.length % 4)) % 4)]);
const unicode = (text: string) => Buffer.from(`${text}\0`, "utf16le");
const ansi = (text: string) => Buffer.from(`${text}\0`, "latin1");

/** A variable property: how many values, then each with its length, padded to four. */
const variable = (id: number, type: number, data: Buffer) => Buffer.concat([u16(type), u16(id), u32(1), u32(data.length), pad(data)]);
const long = (id: number, value: number) => Buffer.concat([u16(3), u16(id), u32(value)]);
const time = (id: number, iso: string) => {
  const out = Buffer.alloc(8);
  out.writeBigUInt64LE(BigInt(Date.parse(iso) + 11_644_473_600_000) * 10_000n);
  return Buffer.concat([u16(0x40), u16(id), out]);
};
const props = (...list: Buffer[]) => Buffer.concat([u32(list.length), ...list]);

const attribute = (level: number, id: number, data: Buffer) => Buffer.concat([Buffer.from([level]), u32(id), u32(data.length), data, u16(data.reduce((sum, byte) => (sum + byte) & 0xffff, 0))]);
const tnef = (...attributes: Buffer[]) => Buffer.concat([u32(0x223e9f78), u16(1), ...attributes]);
const open = (bytes: Uint8Array) => openMail(bytes, "winmail.dat");
const textOf = (part: { read: () => Uint8Array }) => Buffer.from(part.read()).toString("latin1");

const RENDERING = attribute(2, 0x00069002, Buffer.alloc(14));
const MESSAGE_GUID = Buffer.from([7, 3, 2, 0, 0, 0, 0, 0, 0xc0, 0, 0, 0, 0, 0, 0, 0x46]);
/** A named property, as Outlook puts among the others: it must be stepped over. */
const NAMED = Buffer.concat([u16(3), u16(0x8001), Buffer.alloc(16, 1), u32(1), u32(6), pad(Buffer.from("abc", "utf16le")), u32(7)]);

const attachment = (name: string, content: string) => Buffer.concat([
  RENDERING,
  attribute(2, 0x00018010, ansi("SHORT~1.TXT")),
  attribute(2, 0x0006800f, Buffer.from(content)),
  attribute(2, 0x00069005, props(variable(0x3707, 0x1f, unicode(name)), variable(0x370e, 0x1e, ansi("text/plain")))),
]);

const WHOLE = tnef(
  attribute(1, 0x00069007, Buffer.concat([u32(1251), u32(0)])),
  attribute(1, 0x00018004, ansi("\xcf\xf0\xe8")),
  attribute(1, 0x00069004, Buffer.concat([u32(1), props(long(0x0c15, 1), variable(0x3001, 0x1f, unicode("Bruno")), variable(0x39fe, 0x1f, unicode("bruno@example.com")))])),
  attribute(1, 0x00069003, props(NAMED, variable(0x0c1a, 0x1f, unicode("Ana")), variable(0x5d01, 0x1f, unicode("ana@example.com")), time(0x0039, "2026-03-04T12:30:00Z"), variable(0x1000, 0x1f, unicode("see attached")))),
  attachment("relatório of the year.txt", "first file"),
  attachment("second.txt", "second file"),
);

describe("winmail.dat", () => {
  it("lists the attachments with their long names", async () => {
    const mail = await open(WHOLE);
    expect(mail.parts.map(({ name, type, size }) => [name, type, size])).toEqual([["relatório of the year.txt", "text/plain", 10], ["second.txt", "text/plain", 11]]);
    expect(textOf(mail.parts[1])).toBe("second file");
  });

  it("reads who, when, and the words", async () => {
    const mail = await open(WHOLE);
    expect(mail.kind).toBe("tnef");
    expect(mail.subject).toBe("При");
    expect(mail.from).toEqual([{ name: "Ana", address: "ana@example.com" }]);
    expect(mail.to).toEqual([{ name: "Bruno", address: "bruno@example.com" }]);
    expect(mail.date?.at).toBe(Date.parse("2026-03-04T12:30:00Z"));
    expect(mail.text).toBe("see attached");
  });

  it("takes the body out of compressed RTF", async () => {
    const rtf = "{\\rtf1\\ansi\\fromhtml1 {\\*\\htmltag64 <b>}bold{\\*\\htmltag72 </b>}}";
    const stored = Buffer.concat([u32(rtf.length + 12), u32(rtf.length), u32(0x414c454d), u32(0), Buffer.from(rtf)]);
    expect((await open(tnef(attribute(1, 0x00069003, props(variable(0x1009, 0x102, stored)))))).html).toBe("<b>bold</b>");
  });

  it("opens a message kept as an attachment", async () => {
    const inner = tnef(attribute(1, 0x00069003, props(variable(0x0037, 0x1f, unicode("Inner")))));
    const object = Buffer.concat([u16(0x0d), u16(0x3701), u32(1), u32(16 + inner.length), pad(Buffer.concat([MESSAGE_GUID, inner]))]);
    const mail = await open(tnef(RENDERING, attribute(2, 0x00069005, props(object, variable(0x3001, 0x1f, unicode("Forwarded"))))));
    expect(mail.parts[0].name).toBe("Forwarded.tnef");
    expect((await openMail(mail.parts[0].read(), mail.parts[0].name)).subject).toBe("Inner");
  });

  it("gives what came before a cut, and says so when nothing did", async () => {
    const cut = WHOLE.subarray(0, WHOLE.length - 20);
    expect((await open(cut)).parts.length).toBeGreaterThan(0);
    await expect(open(WHOLE.subarray(0, 12))).rejects.toThrow("damaged");
  });

  it("says when it was cut, and offers no empty file in place of a lost one", async () => {
    expect((await open(WHOLE)).isCut).toBeFalsy();
    const whole = tnef(attachment("first.txt", "first file"), attachment("report.pdf", "x".repeat(500)));
    const cut = await open(whole.subarray(0, whole.indexOf("xxxx") + 40));
    expect(cut.isCut).toBe(true);
    expect(cut.parts.map(({ name }) => name)).toEqual(["first.txt"]);
  });

  it("keeps a file that was empty to begin with", async () => {
    const mail = await open(tnef(attachment("empty.txt", "")));
    expect([mail.isCut ?? false, mail.parts.map(({ name, size }) => [name, size])]).toEqual([false, [["empty.txt", 0]]]);
  });

  it("reads past a property it does not know, and says something was left", async () => {
    const strange = Buffer.concat([u16(0x0077), u16(0x6000), u32(5)]);
    const mail = await open(tnef(
      attribute(1, 0x00069003, props(variable(0x0037, 0x1f, unicode("Kept")), strange, variable(0x1000, 0x1f, unicode("lost")))),
      attachment("after.txt", "still here"),
    ));
    expect([mail.subject, mail.isCut, mail.parts.map(({ name }) => name)]).toEqual(["Kept", true, ["after.txt"]]);
  });

  it("steps over a property with no value at all", async () => {
    const nothing = Buffer.concat([u16(0x0001), u16(0x6001)]);
    const mail = await open(tnef(attribute(1, 0x00069003, props(nothing, variable(0x0037, 0x1f, unicode("After nothing"))))));
    expect([mail.subject, mail.isCut ?? false]).toEqual(["After nothing", false]);
  });
});
