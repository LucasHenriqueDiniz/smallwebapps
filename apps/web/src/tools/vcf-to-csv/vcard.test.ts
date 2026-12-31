/** The cards are written here line by line, the way phones and address books write them. All the people are made up. */
import { describe, expect, it } from "vitest";
import { sayBirthday } from "./contact";
import { readVcards } from "./vcard";

const utf8 = (text: string) => new TextEncoder().encode(text);
/** One byte per letter, as a file in the old Western letters. */
const western = (text: string) => Uint8Array.from(text, (letter) => letter.charCodeAt(0));
const card = (...lines: string[]) => ["BEGIN:VCARD", "VERSION:3.0", ...lines, "END:VCARD"].join("\r\n");
const read = (...lines: string[]) => readVcards(utf8(card(...lines)))!.contacts[0];
const read21 = (...lines: string[]) => readVcards(utf8(["BEGIN:VCARD", "VERSION:2.1", ...lines, "END:VCARD"].join("\r\n")))!.contacts[0];

describe("a card", () => {
  it("gives the parts of a name, the company, the job and the notes", () => {
    const contact = read(
      "FN:Dr. Ana Paula Lima Jr.", "N:Lima;Ana;Paula;Dr.;Jr.", "NICKNAME:Aninha", "ORG:Padaria Sol;Sales;North", "TITLE:Baker",
      "NOTE:Likes\\, a lot\\; really\\nSecond line \\\\ end", "URL:https://example.com/ana", "CATEGORIES:friends,work\\, old",
    );
    expect(contact).toMatchObject({
      name: "Dr. Ana Paula Lima Jr.", last: "Lima", first: "Ana", middle: "Paula", prefix: "Dr.", suffix: "Jr.", nickname: "Aninha",
      company: "Padaria Sol", department: "Sales, North", title: "Baker", notes: "Likes, a lot; really\nSecond line \\ end",
      urls: [{ value: "https://example.com/ana", type: "" }], categories: ["friends", "work, old"],
    });
  });

  it("gives an address in its seven parts", () => {
    expect(read("FN:A", "ADR;TYPE=HOME:PO 1;Apt 2;Rua das Flores\\, 10;Recife;PE;50000-000;Brazil").addresses).toEqual([
      { type: "Home", poBox: "PO 1", extended: "Apt 2", street: "Rua das Flores, 10", city: "Recife", region: "PE", zip: "50000-000", country: "Brazil" },
    ]);
  });

  it("names a contact that has no FN", () => {
    expect(read("N:Lima;Ana;;;").name).toBe("Ana Lima");
    expect(read("ORG:Padaria Sol").name).toBe("Padaria Sol");
    expect(read("TEL:+55 11 98888-7777").name).toBe("+55 11 98888-7777");
  });

  it("reads the types of a number in all their spellings", () => {
    const { phones } = read("FN:A", "TEL;TYPE=CELL,VOICE:111", 'TEL;TYPE="cell,voice":222', "TEL;CELL;PREF:333", "TEL;TYPE=WORK;TYPE=FAX:444", "TEL;TYPE=VOICE:555", "TEL;VALUE=uri;TYPE=home:tel:+1-555-0100;ext=12");
    expect(phones).toEqual([
      { value: "111", type: "Mobile" }, { value: "222", type: "Mobile" }, { value: "333", type: "Mobile" },
      { value: "444", type: "Work fax" }, { value: "555", type: "" }, { value: "+1-555-0100 ext. 12", type: "Home" },
    ]);
  });

  it("takes the label of a group, Apple's own ones without their marks", () => {
    const { phones, emails } = read("FN:A", "item1.TEL:111", "item1.X-ABLabel:_$!<Mobile>!$_", "item2.X-ABLabel:Grandma", "item2.EMAIL;TYPE=INTERNET:a@example.com");
    expect([phones, emails]).toEqual([[{ value: "111", type: "Mobile" }], [{ value: "a@example.com", type: "Grandma" }]]);
  });

  it("reads a birthday in the three ways, and Apple's way of leaving the year out", () => {
    const born = (line: string) => read("FN:A", line).birthday;
    expect(["BDAY:19900401", "BDAY:1990-04-01", "BDAY:1990-04-01T00:00:00Z", "BDAY:--0401", "BDAY;X-APPLE-OMIT-YEAR=1604:1604-04-01"].map(born))
      .toEqual(["1990-04-01", "1990-04-01", "1990-04-01", "--04-01", "--04-01"]);
    expect(born("BDAY;VALUE=text:next spring")).toBe("next spring");
    expect([sayBirthday("1990-04-01"), sayBirthday("--04-01")]).toEqual(["1 April 1990", "1 April"]);
  });
});

describe("folded lines", () => {
  it("of 3.0 lose the space they begin with, even in the middle of a letter", () => {
    const bytes = utf8(card("FN:Joa", "NOTE:one two", " three"));
    expect(readVcards(bytes)!.contacts[0].notes).toBe("one twothree");
    const whole = utf8(card("FN:João"));
    const cut = whole.indexOf(0xc3) + 1;
    const folded = Uint8Array.from([...whole.subarray(0, cut), 13, 10, 32, ...whole.subarray(cut)]);
    expect(readVcards(folded)!.contacts[0].name).toBe("João");
  });

  it("of 2.1 keep it", () => {
    expect(read21("FN:A", "NOTE:one", " two").notes).toBe("one two");
  });

  it("of quoted-printable end with =, and the next line may begin with a space", () => {
    const contact = read21("N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:Gon=C3=A7alves;Jo=C3=A3o;;;", "NOTE;ENCODING=QUOTED-PRINTABLE:first=0D=0Asecond=", " line=3D1", "TEL;CELL:111");
    expect(contact).toMatchObject({ name: "João Gonçalves", notes: "first\nsecond line=1", phones: [{ value: "111", type: "Mobile" }] });
  });
});

describe("the letters of a file", () => {
  it("are those each line names", () => {
    const text = card("FN;CHARSET=ISO-8859-1:Fran\xe7ois", "NOTE;CHARSET=windows-1252:\x93quoted\x94");
    expect(readVcards(western(text))!.contacts[0]).toMatchObject({ name: "François", notes: "“quoted”" });
  });

  it("are guessed when no line names them", () => {
    expect(readVcards(western(card("FN:Jos\xe9")))!.contacts[0].name).toBe("José");
    expect(read("FN:José 🐜").name).toBe("José 🐜");
  });

  it("are read from a file saved in UTF-16, either way round", () => {
    const little = Buffer.from(`\ufeff${card("FN:Zoë")}`, "utf16le");
    const big = Buffer.from(little).swap16();
    expect([little, big].map((bytes) => readVcards(bytes)!.contacts[0].name)).toEqual(["Zoë", "Zoë"]);
  });

  it("start after the mark of a UTF-8 file, with any line ends", () => {
    for (const end of ["\r\n", "\n", "\r"]) {
      const text = `\ufeff${card("FN:A", "TEL:111").replaceAll("\r\n", end)}`;
      expect(readVcards(utf8(text))!.contacts[0].phones).toHaveLength(1);
    }
  });
});

describe("a whole file", () => {
  it("holds cards of the three versions, one without END, and one with a card inside", () => {
    const file = [
      "BEGIN:VCARD", "VERSION:2.1", "FN:Old", "AGENT:", "BEGIN:VCARD", "FN:Assistant", "TEL:999", "END:VCARD", "TEL:111", "END:VCARD",
      "BEGIN:VCARD", "VERSION:3.0", "FN:No end", "TEL:222",
      "BEGIN:VCARD", "VERSION:4.0", "FN:New", "TEL;VALUE=uri:tel:333", "END:VCARD",
      "BEGIN:VCARD", "VERSION:3.0", "FN:Cut short",
    ].join("\n");
    const { contacts } = readVcards(utf8(file))!;
    expect(contacts.map(({ name, phones }) => [name, phones.map(({ value }) => value)])).toEqual([["Old", ["111"]], ["No end", ["222"]], ["New", ["333"]], ["Cut short", []]]);
  });

  it("counts the pictures, skips their letters and counts what it leaves out", () => {
    const file = [
      card("FN:A", "PHOTO;ENCODING=b;TYPE=JPEG:/9j/4AAQ", " SkZJRgAB", "X-SOCIALPROFILE:x", "X-SOCIALPROFILE:y", "IMPP:aim:a", "REV:2026-01-01"),
      // Some write the rest of a picture with no space in front, and end it with an empty line.
      ["BEGIN:VCARD", "VERSION:2.1", "FN:B", "PHOTO;ENCODING=BASE64;JPEG:", "/9j/4AAQSkZJ", "RgABAQAAAQAB", "", "TEL:1", "END:VCARD"].join("\r\n"),
    ].join("\r\n");
    const reading = readVcards(utf8(file))!;
    expect(reading.photos).toBe(2);
    expect(reading.leftOut).toEqual({ "X-SOCIALPROFILE": 2, IMPP: 1 });
    expect(reading.contacts.map(({ name, phones }) => [name, phones.length])).toEqual([["A", 0], ["B", 1]]);
  });

  it("is not a contacts file without a card", () => {
    expect(readVcards(utf8("name,phone\nAna,111"))).toBeNull();
    expect(readVcards(Uint8Array.of(0xff, 0xd8, 0xff, 0xe1, 0, 0))).toBeNull();
    expect(readVcards(new Uint8Array())).toBeNull();
  });

  it("has no contact for an empty card", () => {
    expect(readVcards(utf8(card()))!.contacts).toEqual([]);
  });

  it("keeps a second job title, company or birthday of one card in its notes", () => {
    const card = "BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Ana Lima\r\nTITLE:Doctor\r\nTITLE:Teacher\r\nORG:Clinic;Heart\r\nORG:School\r\nNICKNAME:Aninha\r\nNICKNAME:Nana\r\nBDAY:1990-04-01\r\nBDAY:1991-05-02\r\nNOTE:Likes tea\r\nEND:VCARD\r\n";
    const [ana] = readVcards(new TextEncoder().encode(card))!.contacts;
    expect([ana.title, ana.company, ana.department, ana.nickname, ana.birthday]).toEqual(["Doctor", "Clinic", "Heart", "Aninha", "1990-04-01"]);
    for (const other of ["Teacher", "School", "Nana", "1991-05-02", "Likes tea"]) expect(ana.notes).toContain(other);
  });
});
