/** .msg files written by msg-fixture.ts. */
import { describe, expect, it } from "vitest";
import { buildMsg, type MsgSpec, type Prop } from "./msg-fixture";
import { openMail } from "./open-mail";
import { signed } from "./p7m-fixture";

const open = (spec: MsgSpec) => openMail(buildMsg(spec), "message.msg");
const note: Prop = [0x001a001f, "IPM.Note"];
const bytes = (text: string) => new Uint8Array(Buffer.from(text, "latin1"));
const textOf = (part: { read: () => Uint8Array }) => new TextDecoder().decode(part.read());

/** RTF stored without compression, which the format allows (MS-OXRTFCP). */
function storedRtf(rtf: string): Uint8Array {
  const data = Buffer.alloc(16 + rtf.length);
  data.writeUInt32LE(rtf.length + 12, 0);
  data.writeUInt32LE(rtf.length, 4);
  data.writeUInt32LE(0x414c454d, 8);
  data.write(rtf, 16, "latin1");
  return new Uint8Array(data);
}

describe(".msg", () => {
  it("reads subject, people, date, body and headers", async () => {
    const mail = await open({
      props: [note, [0x0037001f, "Trip to Lisboa"], [0x0c1a001f, "Ana Lima"], [0x5d01001f, "ana@example.com"],
        [0x00390040, new Date("2026-03-04T12:30:00Z")], [0x1000001f, "See you there."],
        [0x007d001f, "Received: from a.example by b.example;\r\n Wed, 4 Mar 2026\r\nDate: Wed, 4 Mar 2026 09:30:00 -0300\r\n"]],
      recipients: [
        [[0x3001001f, "Bruno"], [0x39fe001f, "bruno@example.com"], [0x0c150003, 1]],
        [[0x3001001f, "Carla"], [0x3003001f, "carla@example.com"], [0x0c150003, 2]],
        [[0x3001001f, "Dora"], [0x3003001f, "/O=EXCHANGELABS/OU=GROUP/CN=RECIPIENTS/CN=dora1"], [0x0c150003, 3]],
      ],
    });
    expect(mail.kind).toBe("mail");
    expect(mail.subject).toBe("Trip to Lisboa");
    expect(mail.from).toEqual([{ name: "Ana Lima", address: "ana@example.com" }]);
    expect(mail.to).toEqual([{ name: "Bruno", address: "bruno@example.com" }]);
    expect(mail.cc).toEqual([{ name: "Carla", address: "carla@example.com" }]);
    expect(mail.bcc).toEqual([{ name: "Dora", address: "" }]);
    expect(mail.date).toEqual({ at: Date.parse("2026-03-04T12:30:00Z"), written: "Wed, 4 Mar 2026 09:30:00 -0300" });
    expect(mail.text).toBe("See you there.");
    expect(mail.headers[0]).toContain("Received: from a.example");
    expect(mail.headers).toHaveLength(2);
  });

  it("takes the HTML from the binary property, in its own code page", async () => {
    const html = new Uint8Array([...bytes("<p>"), 0xcf, 0xf0, 0xe8, ...bytes("</p>")]);
    const mail = await open({ props: [note, [0x0037001f, "s"], [0x3fde0003, 1251], [0x10130102, html]] });
    expect(mail.html).toBe("<p>При</p>");
  });

  it.each([
    [1251, "\xcf\xf0\xe8", "При"],
    [932, "\x93\xfa\x96\x7b", "日本"],
    [1252, "caf\xe9 \x80", "café €"],
  ])("reads old 8-bit text of code page %i", async (codepage, raw, expected) => {
    const mail = await open({ props: [note, [0x0037001e, raw], [0x3ffd0003, codepage], [0x1000001e, raw]] });
    expect([mail.subject, mail.text]).toEqual([expected, expected]);
  });

  it("takes the HTML out of the RTF that carries it", async () => {
    const rtf = "{\\rtf1\\ansi\\ansicpg1252\\fromhtml1 {\\*\\htmltag64 <p>}\\htmlrtf \\par \\htmlrtf0 Ol\\'e1{\\*\\htmltag72 </p>}}";
    const mail = await open({ props: [note, [0x0037001f, "s"], [0x10090102, storedRtf(rtf)]] });
    expect(mail.html).toBe("<p>Olá</p>");
    expect(mail.text).toBeNull();
  });

  it("takes the words of an RTF that carries no HTML", async () => {
    const rtf = "{\\rtf1\\ansi{\\fonttbl{\\f0 Arial;}}\\f0 First\\par Second\\par}";
    const mail = await open({ props: [note, [0x0037001f, "s"], [0x10090102, storedRtf(rtf)]] });
    expect([mail.html, mail.text]).toEqual([null, "First\nSecond"]);
  });

  it("gives attachments their bytes, and keeps the id a body can name", async () => {
    const mail = await open({
      props: [note, [0x0037001f, "s"]],
      attachments: [{ props: [[0x3707001f, "notes.txt"], [0x370e001f, "text/plain"], [0x3712001f, "n1@x"], [0x37010102, bytes("hello")]] }],
    });
    expect(mail.parts[0]).toMatchObject({ name: "notes.txt", type: "text/plain", size: 5, contentId: "n1@x" });
    expect(textOf(mail.parts[0])).toBe("hello");
  });

  it("opens a message attached to a message, twice over", async () => {
    const deepest: MsgSpec = { props: [note, [0x0037001f, "Deepest"], [0x1000001f, "bottom"]], attachments: [{ props: [[0x3707001f, "a.txt"], [0x37010102, bytes("deep file")]] }] };
    const middle: MsgSpec = { props: [note, [0x0037001f, "Middle"]], attachments: [{ props: [[0x3001001f, "x"]], embedded: deepest }] };
    const outer = await open({ props: [note, [0x0037001f, "Outer"]], attachments: [{ props: [[0x3001001f, "x"]], embedded: middle }] });
    expect(outer.parts[0].name).toBe("Middle.msg");
    const second = await openMail(outer.parts[0].read(), outer.parts[0].name);
    expect(second.subject).toBe("Middle");
    const third = await openMail(second.parts[0].read(), second.parts[0].name);
    expect([third.subject, third.text]).toEqual(["Deepest", "bottom"]);
    expect(textOf(third.parts[0])).toBe("deep file");
  });

  it("says what a calendar item holds", async () => {
    const appointment = [0x02, 0x20, 0x06, 0, 0, 0, 0, 0, 0xc0, 0, 0, 0, 0, 0, 0, 0x46];
    const mail = await open({
      props: [[0x001a001f, "IPM.Appointment"], [0x0037001f, "Dentist"], [0x80000040, new Date("2026-05-02T13:00:00Z")], [0x8001001f, "Rua Um, 10"]],
      named: { guid: appointment, ids: [0x820d, 0x8208] },
    });
    expect(mail.kind).toBe("item");
    expect(mail.details.map(([label]) => label)).toEqual(["Starts", "Where"]);
    expect(mail.details[1][1]).toBe("Rua Um, 10");
  });

  it("says what a contact holds", async () => {
    const mail = await open({ props: [[0x001a001f, "IPM.Contact"], [0x0037001f, "Eva Reis"], [0x3a16001f, "Acme"], [0x3a1c001f, "+55 11 90000-0000"]] });
    expect(mail.details).toEqual([["Company", "Acme"], ["Mobile", "+55 11 90000-0000"]]);
  });

  it("says when a .msg is not one", async () => {
    await expect(openMail(bytes("hello, not a message at all"), "letter.msg")).rejects.toThrow("not an email file");
    const ole = new Uint8Array(1024);
    ole.set([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    await expect(openMail(ole, "letter.msg")).rejects.toThrow("not an Outlook message");
    await expect(openMail(buildMsg({ props: [] }), "empty.msg")).rejects.toThrow("not an Outlook message");
  });
});

describe(".msg with a document somebody signed", () => {
  it("keeps it as an attachment, with the words of the mail", async () => {
    const content = Buffer.from("Content-Type: text/plain\r\n\r\nother words\r\n");
    const mail = await open({
      props: [note, [0x1000001f, "the words of the mail"]],
      attachments: [{ props: [[0x3707001f, "contrato.pdf.p7m"], [0x37010102, new Uint8Array(signed(content))]] }],
    });
    expect(mail.text).toBe("the words of the mail");
    expect(mail.parts.map(({ name }) => name)).toEqual(["contrato.pdf.p7m"]);
  });

  it("opens the envelope of a mail that is itself signed, and keeps one that holds no message", async () => {
    const signedMail = (content: string) => open({
      props: [[0x001a001f, "IPM.Note.SMIME"]],
      attachments: [{ props: [[0x3707001f, "smime.p7m"], [0x370e001f, "application/pkcs7-mime"], [0x37010102, new Uint8Array(signed(Buffer.from(content)))]] }],
    });
    const opened = await signedMail("Content-Type: text/plain\r\n\r\nsealed words\r\n");
    expect([opened.text?.trim(), opened.parts.length]).toEqual(["sealed words", 0]);
    expect((await signedMail("%PDF-1.4")).parts.map(({ name }) => name)).toEqual(["smime.p7m"]);
  });
});

/** Streams that claim the same bytes, which the library would read once each. */
describe("a .msg whose streams overlap", () => {
  const two = (subject: number, body: number) => buildMsg({ props: [note, [0x0037001f, "s".repeat(subject)], [0x1000001f, "b".repeat(body)]] });
  /** Where the directory entry of the stream with this tag starts. */
  const entryOf = (file: Uint8Array, tag: string) => {
    const view = new DataView(file.buffer, file.byteOffset);
    for (let at = (view.getUint32(0x30, true) + 1) * 512; at < file.length; at += 128) {
      if (Buffer.from(file.subarray(at, at + 62)).toString("utf16le").startsWith(`__substg1.0_${tag}`)) return at;
    }
    throw new Error(`no stream ${tag}`);
  };
  const changed = (file: Uint8Array, change: (view: DataView, subject: number, body: number) => void) => {
    change(new DataView(file.buffer, file.byteOffset), entryOf(file, "0037001F"), entryOf(file, "1000001F"));
    return openMail(file, "a.msg");
  };

  it.each([["long", 5000], ["short", 100]])("turns down two %s streams that start at the same place", async (_, length) => {
    await expect(changed(two(length, length), (view, subject, body) => view.setUint32(body + 116, view.getUint32(subject + 116, true), true))).rejects.toThrow("damaged");
  });

  it("turns down a short stream that starts inside another", async () => {
    await expect(changed(two(200, 100), (view, subject, body) => view.setUint32(body + 116, view.getUint32(subject + 116, true) + 1, true))).rejects.toThrow("damaged");
  });

  it("turns down sizes that add up to more than the file", async () => {
    const file = two(100, 100);
    await expect(changed(file, (view, subject, body) => [subject, body].forEach((at) => view.setUint32(at + 120, Math.floor(file.length * 0.6), true)))).rejects.toThrow("damaged");
  });

  it("still opens a message with hundreds of attachments, long, short and empty", async () => {
    const sizes = [0, 1, 64, 65, 4095, 4096, 5000];
    const mail = await open({
      props: [note, [0x0037001f, "Many"]],
      attachments: Array.from({ length: 210 }, (_, i) => ({ props: [[0x3707001f, `${i}.bin`], [0x37010102, new Uint8Array(sizes[i % sizes.length]).fill(7)]] as Prop[] })),
    });
    expect(mail.parts.map((part) => part.read().length)).toEqual(Array.from({ length: 210 }, (_, i) => sizes[i % sizes.length]));
  });
});

/** Header counts no real file has, which the library would loop on. */
describe("a .msg that lies about itself", () => {
  const good = () => buildMsg({ props: [note, [0x0037001f, "x"]], attachments: [{ props: [[0x3707001f, "a.txt"], [0x37010102, bytes("abc")]] }] });
  const patched = (at: number, value: number) => {
    const file = good();
    new DataView(file.buffer, file.byteOffset).setUint32(at, value, true);
    return file;
  };
  const directoryEntry = (file: Uint8Array, id: number) => {
    const view = new DataView(file.buffer, file.byteOffset);
    return (view.getUint32(0x30, true) + 1) * 512 + id * 128;
  };

  it.each([
    ["FAT sectors", 0x2c], ["mini FAT sectors", 0x40], ["DIFAT sectors", 0x48],
  ])("turns down an impossible count of %s, at once", async (_, at) => {
    const started = performance.now();
    await expect(openMail(patched(at, 0x7fffffff), "a.msg")).rejects.toThrow("damaged");
    expect(performance.now() - started).toBeLessThan(1000);
  });

  it("turns down a sector size no compound file has", async () => {
    await expect(openMail(patched(0x1e, 0x0006001f), "a.msg")).rejects.toThrow("damaged");
  });

  it("turns down a stream longer than the file, and a directory that loops", async () => {
    const long = good();
    new DataView(long.buffer).setUint32(directoryEntry(long, 1) + 120, 0x7ffffff0, true);
    await expect(openMail(long, "a.msg")).rejects.toThrow("damaged");
    const twice = good();
    new DataView(twice.buffer).setUint32(directoryEntry(twice, 1) + 72, 1, true);
    await expect(openMail(twice, "a.msg")).rejects.toThrow("damaged");
  });
});
