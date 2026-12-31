import { strFromU8, unzipSync } from "fflate";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import { describe, expect, it } from "vitest";
import { parseCsv } from "@/lib/csv";
import { writeXlsx } from "@/lib/xlsx";
import { emptyContact, type Contact } from "./contact";
import { OUTLOOK_HEADER, outlookRows } from "./outlook";
import { csvText, tableOf } from "./table";
import { readVcards } from "./vcard";

const ana: Contact = {
  ...emptyContact(), name: "Ana Gonçalves", first: "Ana", last: "Gonçalves", nickname: "=Aninha", birthday: "1990-04-01", notes: "line one\nline \"two\", <b> & \u0001",
  phones: [{ value: "+55 11 98888-7777", type: "Mobile" }, { value: "011 3333-4444", type: "Work" }],
  emails: [{ value: "ana@example.com", type: "Home" }],
};
const bob: Contact = { ...emptyContact(), name: "@bob", phones: [{ value: "0012", type: "" }] };

type Cell = { "@r": string; is: { t: string | { "#text": string } } };

async function cellsOf(rows: string[][]) {
  const files = unzipSync(await writeXlsx(rows, "Contacts"));
  for (const [path, bytes] of Object.entries(files)) expect(XMLValidator.validate(strFromU8(bytes)), path).toBe(true);
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@", parseTagValue: false, trimValues: false, isArray: (name) => name === "c" || name === "row" });
  const sheet = strFromU8(files["xl/worksheets/sheet1.xml"]);
  const cells = (parser.parse(sheet).worksheet.sheetData.row as { c: Cell[] }[]).flatMap((row) => row.c);
  return { sheet, cells: new Map(cells.map((cell) => [cell["@r"], typeof cell.is.t === "string" ? cell.is.t : cell.is.t["#text"]])) };
}

describe("the table", () => {
  it("has a pair of columns for each phone of whoever has the most, and none that nobody fills", () => {
    const [header, first, second] = tableOf([ana, bob]);
    expect(header).toEqual(["Name", "First name", "Last name", "Nickname", "Phone 1", "Phone 1 type", "Phone 2", "Phone 2 type", "Email 1", "Email 1 type", "Birthday", "Notes"]);
    expect(first[4]).toBe("+55 11 98888-7777");
    expect(second.slice(4, 8)).toEqual(["0012", "", "", ""]);
  });
});

describe("the Excel file", () => {
  it("holds every cell as text, with the + and the zeros of a number", async () => {
    const { cells, sheet } = await cellsOf(tableOf([ana, bob]));
    expect([cells.get("A1"), cells.get("A2"), cells.get("E2"), cells.get("G2"), cells.get("E3"), cells.get("D2")]).toEqual(["Name", "Ana Gonçalves", "+55 11 98888-7777", "011 3333-4444", "0012", "=Aninha"]);
    expect(sheet).not.toContain("<f>");
    expect(sheet).toContain('state="frozen"');
  });

  it("leaves out the letters XML refuses, and keeps the rest", async () => {
    const { cells } = await cellsOf(tableOf([ana]));
    expect(cells.get("L2")).toBe('line one\nline "two", <b> & ');
  });

  it("names columns past Z", async () => {
    const { cells } = await cellsOf([Array.from({ length: 28 }, (_, i) => String(i))]);
    expect([cells.get("Z1"), cells.get("AA1"), cells.get("AB1")]).toEqual(["25", "26", "27"]);
  });
});

describe("the CSV file", () => {
  const text = csvText(tableOf([ana, bob]));
  const rows = parseCsv(text.slice(1), ",", false);

  it("starts with the mark that makes Excel read accents, and reads back", () => {
    expect(text.charCodeAt(0)).toBe(0xfeff);
    expect(rows).toHaveLength(3);
    expect(rows[1][0]).toBe("Ana Gonçalves");
    expect(rows[1][11]).toBe('line one\nline "two", <b> & \u0001');
  });

  it("keeps a number as it is, and makes a formula typed by a stranger into text", () => {
    expect([rows[1][4], rows[2][4]]).toEqual(["+55 11 98888-7777", "0012"]);
    expect([rows[1][3], rows[2][0]]).toEqual(["'=Aninha", "'@bob"]);
    expect(csvText([["+1+cmd|' /C calc'!A0", "-2+3"]])).toBe("\ufeff'+1+cmd|' /C calc'!A0,'-2+3\n");
  });
});

describe("a phone in a CSV", () => {
  const numbers = ["+1-555-555-5555 ext. 12", "+55 11 98888-7777", "*144#", "+44 (0)20 7946 0958", "+1 555 555 5555,,12"];
  const attacks = ['=HYPERLINK("https://bad.example","x")', "+cmd|' /C calc'!A0", "+HYPERLINK (1)", "-2+SUM(A1)", "@SUM(1)", "+Sheet2!A1"];
  const contactWith = (value: string): Contact => ({ ...emptyContact(), name: value, phones: [{ value, type: "Mobile" }] });
  const cellsOfPhones = (rows: string[][]) => {
    const [header, ...body] = parseCsv(csvText(rows).slice(1), ",", false);
    return body.map((row) => row.filter((_, i) => /^(Phone 1|Mobile Phone|Name|First Name)$/.test(header[i])));
  };

  it.each([["CSV", tableOf], ["Outlook CSV", outlookRows]])("stays as it is in the %s, also where it stands for the name", (_, rowsOf) => {
    for (const [i, cells] of cellsOfPhones(rowsOf(numbers.map(contactWith))).entries()) expect(cells).toEqual([numbers[i], numbers[i]]);
  });

  it.each([["CSV", tableOf], ["Outlook CSV", outlookRows]])("is made into text in the %s when it could run", (_, rowsOf) => {
    for (const [i, cells] of cellsOfPhones(rowsOf(attacks.map(contactWith))).entries()) expect(cells).toEqual([`'${attacks[i]}`, `'${attacks[i]}`]);
  });
});

describe("the Outlook file", () => {
  const rowOf = (contact: Contact) => {
    const [header, row] = outlookRows([contact]);
    return Object.fromEntries(header.map((column, i) => [column, row[i]]).filter(([, value]) => value !== ""));
  };

  it("has the columns of Microsoft's sample, in its order", () => {
    expect(OUTLOOK_HEADER).toHaveLength(92);
    expect([OUTLOOK_HEADER[0], OUTLOOK_HEADER[1], OUTLOOK_HEADER[91]]).toEqual(["Title", "First Name", "Web Page"]);
    expect(outlookRows([ana, bob]).every((row) => row.length === 92)).toBe(true);
  });

  it("puts each thing under its own column", () => {
    expect(rowOf(ana)).toMatchObject({
      "First Name": "Ana", "Last Name": "Gonçalves", "Mobile Phone": "+55 11 98888-7777", "Business Phone": "011 3333-4444",
      "E-mail Address": "ana@example.com", Birthday: "4/1/1990",
    });
    expect(rowOf(bob)).toEqual({ "First Name": "@bob", "Other Phone": "0012" });
  });

  it.each(["extended", "region", "zip", "poBox"] as const)("does not write over an address that is only a %s", (only) => {
    const empty = { type: "Home", poBox: "", extended: "", street: "", city: "", region: "", zip: "", country: "" };
    const contact: Contact = { ...emptyContact(), name: "Ana", addresses: [{ ...empty, [only]: "first one" }, { ...empty, [only]: "second one" }] };
    const row = rowOf(contact);
    expect(Object.values(row).join("\n")).toContain("first one");
    expect(row.Notes).toBe("Home address: second one");
  });

  it("keeps in Notes what has no column left, so nothing is lost", () => {
    const many = (count: number, type: string) => Array.from({ length: count }, (_, i) => ({ value: `${type}-number-${i}`, type }));
    const address = (type: string, street: string) => ({ type, poBox: "", extended: "", street, city: "Recife", region: "", zip: "", country: "" });
    const crowded: Contact = {
      ...emptyContact(), name: "Many", nickname: "M", birthday: "--04-01",
      phones: [...many(4, "Work"), ...many(2, "Mobile")],
      emails: Array.from({ length: 5 }, (_, i) => ({ value: `m${i}@example.com`, type: "" })),
      addresses: [address("Home", "First street"), address("Home", "Second street")],
      urls: [{ value: "https://a.example", type: "" }, { value: "https://b.example", type: "" }],
    };
    const row = rowOf(crowded);
    const everything = Object.values(row).join("\n");
    for (const { value } of [...crowded.phones, ...crowded.emails, ...crowded.urls]) expect(everything).toContain(value);
    for (const word of ["First street", "Second street", "Nickname: M", "Birthday: 1 April"]) expect(everything).toContain(word);
    expect(row.Notes).toContain("Mobile: Mobile-number-1");
    expect(row.Notes).toContain("m3@example.com");
    expect(row.Birthday).toBeUndefined();
  });
});

describe("5,000 contacts", () => {
  it("are read from one file", () => {
    const cards = Array.from({ length: 5000 }, (_, i) => `BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Pessoa ${i} Gonçalves\r\nTEL;TYPE=CELL:+55 11 9${10_000_000 + i}\r\nEND:VCARD\r\n`);
    const started = performance.now();
    const reading = readVcards(new TextEncoder().encode(cards.join("")))!;
    expect(performance.now() - started).toBeLessThan(1000);
    expect(reading.contacts).toHaveLength(5000);
  });
});
