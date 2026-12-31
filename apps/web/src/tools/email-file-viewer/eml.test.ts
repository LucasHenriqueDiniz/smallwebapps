/** .eml files written by hand. Made-up people only. */
import { describe, expect, it } from "vitest";
import { ENCRYPTED } from "./sealed";
import { openMail } from "./open-mail";
import { locked, signed as sealedWith } from "./p7m-fixture";

const lines = (...rows: string[]) => rows.join("\r\n") + "\r\n";
const open = (source: string | Uint8Array, name = "mail.eml") => openMail(typeof source === "string" ? Buffer.from(source, "latin1") : source, name);
const textOf = (part: { read: () => Uint8Array }) => new TextDecoder().decode(part.read());
const base64 = (text: string | Uint8Array) => Buffer.from(text).toString("base64");

const HEAD = ["From: =?utf-8?Q?Jo=C3=A3o_Ara=C3=BAjo?= <joao@example.com>", "To: Ana <ana@example.com>, team: b@example.com, c@example.com;", "Cc: d@example.com", "Date: Wed, 4 Mar 2026 09:30:00 -0300", "Subject: =?utf-8?B?UmV1bmnDo28=?=", "Message-ID: <1@example.com>", "MIME-Version: 1.0"];

const BOTH = lines(...HEAD,
  "Content-Type: multipart/mixed; boundary=m", "", "--m",
  "Content-Type: multipart/alternative; boundary=a", "", "--a",
  "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: quoted-printable", "", "Ol=C3=A1, plain", "--a",
  "Content-Type: multipart/related; boundary=r", "", "--r",
  "Content-Type: text/html; charset=utf-8", "", '<p>Ol&aacute; <img src="cid:logo@x"></p>', "--r",
  "Content-Type: image/png", "Content-ID: <logo@x>", "Content-Transfer-Encoding: base64", "Content-Disposition: inline", "", base64("PNGBYTES"), "--r--",
  "--a--", "--m",
  "Content-Type: application/pdf", "Content-Disposition: attachment; filename*=UTF-8''or%C3%A7amento%202026.pdf", "Content-Transfer-Encoding: base64", "", base64("%PDF-1.4"), "--m--");

describe(".eml", () => {
  it("reads headers, people, date, both bodies and attachments", async () => {
    const mail = await open(BOTH);
    expect(mail.subject).toBe("Reunião");
    expect(mail.from).toEqual([{ name: "João Araújo", address: "joao@example.com" }]);
    expect(mail.to.map(({ address }) => address)).toEqual(["ana@example.com", "b@example.com", "c@example.com"]);
    expect(mail.cc).toHaveLength(1);
    expect(mail.date).toEqual({ at: Date.parse("2026-03-04T12:30:00Z"), written: "Wed, 4 Mar 2026 09:30:00 -0300" });
    expect(mail.text?.trim()).toBe("Olá, plain");
    expect(mail.html).toContain('cid:logo@x');
    expect(mail.headers).toContain("Message-ID: <1@example.com>");
    expect(mail.parts.map(({ name }) => name)).toEqual(["attachment-1.png", "orçamento 2026.pdf"]);
    expect(mail.parts[0].contentId).toBe("<logo@x>");
    expect(textOf(mail.parts[1])).toBe("%PDF-1.4");
  });

  it("does not make up the body that was not sent", async () => {
    const plain = await open(lines(...HEAD, "Content-Type: text/plain", "", "only text"));
    expect([plain.html, plain.text?.trim()]).toEqual([null, "only text"]);
    const html = await open(lines(...HEAD, "Content-Type: text/html", "", "<p>only html</p>"));
    expect([html.text, html.html?.trim()]).toEqual([null, "<p>only html</p>"]);
  });

  it.each([
    ["iso-2022-jp", "\x1b$BF|K\\\x1b(B", "日本"],
    ["windows-1252", "caf\xe9 \x93x\x94", "café “x”"],
    ["windows-1251", "\xcf\xf0\xe8", "При"],
  ])("reads a body in %s", async (charset, raw, expected) => {
    const mail = await open(lines(...HEAD, `Content-Type: text/plain; charset=${charset}`, "Content-Transfer-Encoding: 8bit", "", raw));
    expect(mail.text?.trim()).toBe(expected);
  });

  it("keeps a message inside a message as something to open", async () => {
    const inner = lines("From: x@example.com", "Subject: Inner", "", "inside");
    const outer = await open(lines(...HEAD, "Content-Type: multipart/mixed; boundary=m", "", "--m", "Content-Type: text/plain", "", "outer", "--m", "Content-Type: message/rfc822", "", inner, "--m--"));
    expect(outer.text?.trim()).toBe("outer");
    expect(outer.parts.map(({ name }) => name)).toEqual(["Attached message.eml"]);
    expect((await open(outer.parts[0].read())).subject).toBe("Inner");
  });

  it("strips what an attachment name could hide", async () => {
    const mail = await open(lines(...HEAD, "Content-Type: multipart/mixed; boundary=m", "", "--m", 'Content-Type: application/octet-stream; name="=?utf-8?B?Li4vLi4vaW52b2ljZeKArmZkcC5leGU=?="', "Content-Disposition: attachment", "", "x", "--m--"));
    expect(mail.parts[0].name).toBe("_.._invoice_fdp.exe");
  });

  it("says that an encrypted email cannot be opened here", async () => {
    const enveloped = Uint8Array.from([0x30, 0x0f, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x07, 0x03, 0xa0, 0x02, 0x30, 0x00]);
    await expect(open(lines(...HEAD, 'Content-Type: application/pkcs7-mime; smime-type=enveloped-data; name="smime.p7m"', "Content-Transfer-Encoding: base64", "", base64(enveloped)))).rejects.toThrow(ENCRYPTED);
    await expect(open(lines(...HEAD, 'Content-Type: multipart/encrypted; protocol="application/pgp-encrypted"; boundary=e', "", "--e", "Content-Type: application/pgp-encrypted", "", "Version: 1", "--e--"))).rejects.toThrow(ENCRYPTED);
  });

  it("opens a signed email, clear or in one piece", async () => {
    const signed = lines(...HEAD, 'Content-Type: multipart/signed; protocol="application/pkcs7-signature"; boundary=s', "", "--s", "Content-Type: text/plain", "", "signed words", "--s", 'Content-Type: application/pkcs7-signature; name="smime.p7s"', "Content-Transfer-Encoding: base64", "", base64("sig"), "--s--");
    expect((await open(signed)).text?.trim()).toBe("signed words");

    const content = Buffer.from(lines("Content-Type: text/plain", "", "sealed words"));
    const der = (tag: number, ...body: (number | Uint8Array)[]) => {
      const inner = Buffer.concat(body.map((each) => (typeof each === "number" ? Buffer.from([each]) : each)));
      return Buffer.concat([Buffer.from(inner.length < 128 ? [tag, inner.length] : [tag, 0x82, inner.length >> 8, inner.length & 255]), inner]);
    };
    const oid = (last: number) => der(0x06, Uint8Array.from([0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x07, last]));
    const signedData = der(0x30, der(0x02, 1), der(0x31), der(0x30, oid(1), der(0xa0, der(0x04, content))));
    const p7m = der(0x30, oid(2), der(0xa0, signedData));
    const mail = await open(lines(...HEAD, 'Content-Type: application/pkcs7-mime; smime-type=signed-data; name="smime.p7m"', "Content-Transfer-Encoding: base64", "", base64(p7m)));
    expect(mail.text?.trim()).toBe("sealed words");
    expect(mail.parts).toEqual([]);
  });

  const attached = (name: string, bytes: Uint8Array) => ["--m", `Content-Type: application/pkcs7-mime; name="${name}"`, `Content-Disposition: attachment; filename="${name}"`, "Content-Transfer-Encoding: base64", "", base64(bytes)];
  const sealedWhole = (bytes: Uint8Array) => lines(...HEAD, 'Content-Type: application/pkcs7-mime; name="smime.p7m"', "Content-Transfer-Encoding: base64", "", base64(bytes));

  it("leaves a signed or locked document attached to a mail as an attachment", async () => {
    const mail = await open(lines(...HEAD, "Content-Type: multipart/mixed; boundary=m", "", "--m", "Content-Type: text/plain", "", "the words of the mail",
      ...attached("contrato.pdf.p7m", sealedWith(Buffer.from("%PDF-1.4 contract"))), ...attached("segredo.pdf.p7m", locked()), "--m--"));
    expect(mail.text?.trim()).toBe("the words of the mail");
    expect(mail.parts.map(({ name }) => name)).toEqual(["contrato.pdf.p7m", "segredo.pdf.p7m"]);
  });

  it("keeps a sealed piece that is not a message, instead of showing it as words", async () => {
    const mail = await open(sealedWhole(sealedWith(Buffer.from("%PDF-1.4 contract"))));
    expect(mail.text).toBeNull();
    expect(mail.parts.map(({ name }) => name)).toEqual(["smime.p7m"]);
  });

  it("keeps the envelope it will not go deeper into", async () => {
    let source = lines("Content-Type: text/plain", "", "the middle");
    for (let level = 0; level < 6; level++) source = sealedWhole(sealedWith(Buffer.from(source, "latin1")));
    const mail = await open(source);
    expect(mail.parts.map(({ name }) => name)).toEqual(["smime.p7m"]);
  });

  it.each([
    ["!BDN....", "archive.pst", ".pst or .ost"],
    ["From a@example.com Wed Mar  4 09:30:00 2026\nSubject: 1\n\nx\n\nFrom b@example.com Wed Mar  4 09:31:00 2026\nSubject: 2\n\ny\n", "Inbox", "mailbox"],
    ["PK\x03\x04 not mail", "a.eml", "not an email file"],
    ["", "a.eml", "empty"],
  ])("turns down %j", async (content, name, message) => {
    await expect(open(content, name)).rejects.toThrow(message);
  });
});

describe("a cut .eml", () => {
  const split = (parameters: string, boundary: string, end = `--${boundary}--`) =>
    lines(`Content-Type: multipart/mixed; ${parameters}`, "", `--${boundary}`, "Content-Type: text/plain", "", "hello", end);

  it.each([
    ["a quoted semicolon", 'boundary="a;b"', "a;b"],
    ["a comment after it", "boundary=REAL (generated)", "REAL"],
    ["another name that ends the same", "x-boundary=zzz; boundary=REAL", "REAL"],
    ["an escaped letter", 'boundary="ab\\c"', "abc"],
    ["a boundary written in two pieces", 'boundary*0="abc"; boundary*1="def"', "abcdef"],
    ["a space inside the quotes", 'boundary="b1 "', "b1"],
  ])("reads %s as the mail program does", async (_, parameters, boundary) => {
    const whole = await open(split(parameters, boundary));
    expect([whole.text?.trim(), whole.isCut]).toEqual(["hello", false]);
    expect((await open(split(parameters, boundary, ""))).isCut).toBe(true);
  });

  const whole = BOTH;
  it("says that some of it is missing", async () => {
    expect((await open(whole)).isCut).toBeFalsy();
    expect((await open(whole.slice(0, whole.lastIndexOf("%PDF") - 40))).isCut).toBe(true);
  });
});
