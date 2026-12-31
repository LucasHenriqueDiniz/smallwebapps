import { describe, expect, it } from "vitest";
import { emptyContact, type Contact } from "./contact";
import { findDuplicates, nameWords } from "./duplicates";
import { joinAll, joinContacts } from "./join";
import { samePhone } from "./phone";

type Given = { phones?: string[]; emails?: string[]; birthday?: string; company?: string; notes?: string };

const person = (name: string, { phones = [], emails = [], ...rest }: Given = {}): Contact => ({
  ...emptyContact(), name, ...rest,
  phones: phones.map((value) => ({ value, type: "Mobile" })),
  emails: emails.map((value) => ({ value, type: "" })),
});
const groups = (...people: Contact[]) => findDuplicates(people);

describe("one number written two ways", () => {
  it("is one number", () => {
    expect(samePhone("+55 11 98888-7777", "011988887777")).toBe(true);
    expect(samePhone("+44 20 7946 0958", "020 7946 0958")).toBe(true);
    expect(samePhone("(11) 98888-7777 ext. 4", "988887777 x4")).toBe(true);
    expect(samePhone("11 98888-7777 ramal 12", "(11) 98888-7777 extension 12")).toBe(true);
    expect(samePhone("+44 (0)20 7946 0958", "020 7946 0958")).toBe(true);
    expect(samePhone("\u202a+55 11 98888-7777\u202c", "011 98888\u20117777")).toBe(true);
    expect(samePhone("*144#", "*144#")).toBe(true);
  });

  it("is not two numbers that only end alike in another area, or two short codes", () => {
    expect(samePhone("11 3333-4444", "21 3333-4444")).toBe(false);
    expect(samePhone("12345", "912345")).toBe(false);
    expect(samePhone("", "")).toBe(false);
  });
});

describe("two numbers that dial two things", () => {
  const apart = [
    ["+1 555 555 5555 ext. 1", "+1 555 555 5555 ext. 2"],
    ["+1 555 555 5555 ext. 1", "+1 555 555 5555"],
    ["+1 555 555 5555 x12", "+1 555 555 5555 x13"],
    ["11 3333-4444 ramal 12", "11 3333-4444 ramal 13"],
    ["+1 555 555 5555,12", "+1 555 555 5555,13"],
    ["+1 555 555 5555p12", "+1 555 555 5555"],
    ["+1 555 555 5555;12", "+1 555 555 5555;13"],
    ["*144#", "144"],
    ["*144#", "#144#"],
    ["*12*345#", "*123*45#"],
    ["+55 11 98888-7777#", "+55 11 98888-7777"],
    ["1-800-55-FLOWERS", "1-800-55-FLORIST"],
    ["+1 234 567 8900", "+91 234 567 8900"],
    ["0190 123", "190 123"],
  ];

  it.each(apart)("%s is not %s", (one, other) => {
    expect(samePhone(one, other)).toBe(false);
    expect(samePhone(other, one)).toBe(false);
  });

  it("are both kept when the cards are joined, also when one card holds both", () => {
    const two = person("Ana", { phones: ["+1 555 555 5555 ext. 1", "+1 555 555 5555 ext. 2", "*144#", "144"] });
    const joined = joinContacts([two, person("Ana", { phones: ["+1 555 555 5555"] })]);
    expect(joined.phones.map(({ value }) => value)).toEqual(["+1 555 555 5555 ext. 1", "+1 555 555 5555 ext. 2", "*144#", "144", "+1 555 555 5555"]);
  });
});

describe("names in other letters", () => {
  const home = { phones: ["11 98888-7777"] };

  it.each([["มานี", "มานะ"], ["किरण", "करण"], ["がっこう", "かっこう"], ["🌸", "🌺"], ["Ana 🌸", "Ana 🌺"]])("%s is not %s", (one, other) => {
    expect(groups(person(one, home), person(other, home))).toEqual([]);
  });

  it("still go without the accents of Latin, Greek and Cyrillic letters", () => {
    expect(nameWords("João Gonçalves")).toEqual(["joao", "goncalves"]);
    expect(nameWords("Ελένη")).toEqual(["ελενη"]);
    expect(nameWords("Алёна")).toEqual(["алена"]);
    expect(nameWords("İlkay")).toEqual(["ilkay"]);
    expect(nameWords("มานี ใจดี")).toEqual(["มานี", "ใจดี"]);
  });

  it("are written down whenever the one that goes was typed any other way", () => {
    for (const other of ["Araujo, Joao", "Joao Araujo", "João  Araújo"]) {
      expect(joinContacts([person("João Araújo", home), person(other, home)]).notes).toBe(`Also saved as ${other}`);
    }
    expect(joinContacts([person("João Araújo", home), person(" joão araújo ", home)]).notes).toBe("");
    // The same letters written in the other of the two ways Unicode has.
    expect(joinContacts([person("João", home), person("Joa\u0303o", home)]).notes).toBe("");
  });
});

describe("a father and a son told apart only by the suffix of the card", () => {
  it("are not one", () => {
    const home = { phones: ["11 3333-4444"] };
    expect(groups(person("José Silva", home), { ...person("José Silva", home), suffix: "Jr." })).toEqual([]);
  });
});

describe("duplicates", () => {
  it("are the same number or email with a name that matches or is contained", () => {
    expect(groups(person("Ana Lima", { phones: ["+55 11 98888-7777"] }), person("ana lima", { phones: ["011988887777"] }))).toEqual([[0, 1]]);
    expect(groups(person("Ana", { emails: ["A@x.com"] }), person("Ana Paula", { emails: ["a@x.com"] }))).toEqual([[0, 1]]);
    expect(groups(person("João Araújo", { phones: ["988887777"] }), person("Araujo, Joao", { phones: ["988887777"] }))).toEqual([[0, 1]]);
  });

  it("are the same name with nothing that says otherwise", () => {
    expect(groups(person("Ana Lima", { phones: ["111111111"] }), person("Ana Lima", { emails: ["a@x.com"] }))).toEqual([[0, 1]]);
  });

  it("are not a father and a son with one landline", () => {
    const home = { phones: ["11 3333-4444"] };
    expect(groups(person("José Silva", home), person("José Silva Filho", home))).toEqual([]);
    expect(groups(person("José Silva", home), person("Pedro Silva", home))).toEqual([]);
    expect(groups(person("José Silva Júnior", home), person("José Silva Neto", home))).toEqual([]);
  });

  it("are not two people of one company", () => {
    const desk = { phones: ["+1 212 555 0100"], company: "Acme" };
    expect(groups(person("Maria Souza", desk), person("Carlos Dias", desk))).toEqual([]);
  });

  it("are not Ana and Ana Paula with different numbers, nor two of one name with different numbers", () => {
    expect(groups(person("Ana", { phones: ["11 91111-1111"] }), person("Ana Paula", { phones: ["11 92222-2222"] }))).toEqual([]);
    expect(groups(person("João", { phones: ["11 91111-1111"] }), person("João", { phones: ["11 92222-2222"] }))).toEqual([]);
    expect(groups(person("Ana", { emails: ["a@x.com"] }), person("Ana Paula", {}))).toEqual([]);
  });

  it("are not two with different birthdays", () => {
    const one = { phones: ["988887777"] };
    expect(groups(person("Ana", { ...one, birthday: "1990-01-01" }), person("Ana", { ...one, birthday: "1991-01-01" }))).toEqual([]);
  });

  it("do not chain strangers through a number they share", () => {
    const home = { phones: ["11 3333-4444"] };
    expect(groups(person("Ana", home), person("Ana Paula", home), person("Ana Maria", home))).toEqual([[0, 1]]);
  });

  it("include a number saved with no name only with another such", () => {
    const number = { phones: ["11 98888-7777"] };
    expect(groups(person("11 98888-7777", number), person("Ana", number), person("11 98888-7777", number))).toEqual([[0, 2]]);
  });

  it("are found in 5,000 contacts in under a second", () => {
    const people = Array.from({ length: 5000 }, (_, i) => person(`Person ${i % 4500} Silva`, { phones: [`11 9${String(10_000_000 + (i % 4500))}`], emails: [`p${i % 4500}@x.com`] }));
    const started = performance.now();
    const found = findDuplicates(people);
    expect(performance.now() - started).toBeLessThan(1000);
    expect(found).toHaveLength(500);
  });
});

describe("joining", () => {
  const short = person("Ana", { phones: ["011988887777", "11 3333-4444"], emails: ["ana@x.com"], company: "Sol", notes: "old note" });
  const long = person("Ana Paula", { phones: ["+55 11 98888-7777"], emails: ["ANA@x.com", "ana@work.com"], company: "Lua", birthday: "1990-04-01" });

  it("keeps the fullest name and every different phone and email", () => {
    const joined = joinContacts([short, long]);
    expect(joined.name).toBe("Ana Paula");
    expect(joined.phones.map(({ value }) => value)).toEqual(["+55 11 98888-7777", "11 3333-4444"]);
    expect(joined.emails.map(({ value }) => value)).toEqual(["ANA@x.com", "ana@work.com"]);
    expect(joined.birthday).toBe("1990-04-01");
  });

  it("loses nothing: what has no room goes to the notes", () => {
    const { company, notes } = joinContacts([short, long]);
    expect(company).toBe("Lua");
    expect(notes).toBe("old note\nAlso company: Sol\nAlso saved as Ana");
  });

  it("puts the joined one where the first was, and leaves the rest alone", () => {
    const people = [short, person("Bob"), long, person("Eve")];
    expect(joinAll(people, [[0, 2]]).map(({ name }) => name)).toEqual(["Ana Paula", "Bob", "Eve"]);
    expect(people).toHaveLength(4);
    expect(short.phones).toHaveLength(2);
  });
});

/** A card with something of its own in every field. */
const filled = (n: number): Contact => ({
  name: `Name${n}`, prefix: `Prefix${n}`, first: `First${n}`, middle: `Middle${n}`, last: `Last${n}`, suffix: `Suffix${n}`,
  nickname: `Nick${n}`, company: `Company${n}`, department: `Department${n}`, title: `Title${n}`,
  phones: [{ value: `+1 555 000 000${n}`, type: `PhoneType${n}` }],
  emails: [{ value: `mail${n}@example.com`, type: `EmailType${n}` }],
  addresses: [{ type: `AddressType${n}`, poBox: `Box${n}`, extended: `Extended${n}`, street: `Street${n}`, city: `City${n}`, region: `Region${n}`, zip: `Zip${n}`, country: `Country${n}` }],
  urls: [{ value: `https://example.com/${n}`, type: `UrlType${n}` }],
  birthday: `199${n}-01-02`, notes: `Notes${n}`, categories: [`Category${n}`],
});

const valuesIn = (thing: unknown): string[] => (typeof thing === "string" ? [thing] : Object.values(thing as object).flatMap(valuesIn));

describe("nothing is lost in joining", () => {
  it("keeps every value of two cards filled in every field with different things", () => {
    const [one, two] = [filled(1), filled(2)];
    const everything = valuesIn(joinContacts([one, two])).join("\n");
    for (const value of [...valuesIn(one), ...valuesIn(two)]) expect(everything).toContain(value);
  });

  it("fills the empty parts of a name from the other card when the rest agrees", () => {
    const short = { ...person("Ana Lima"), first: "Ana", last: "Lima" };
    const long = { ...short, prefix: "Dr.", middle: "Paula", suffix: "PhD" };
    expect(joinContacts([short, long])).toMatchObject({ prefix: "Dr.", first: "Ana", middle: "Paula", last: "Lima", suffix: "PhD", notes: "" });
  });

  it("does not mix the parts of two names that disagree, and writes down what it did not take", () => {
    const one = { ...person("Ana Paula"), first: "Ana Paula" };
    const two = { ...person("Ana"), first: "Ana", middle: "Paula", last: "Lima" };
    const joined = joinContacts([one, two]);
    expect([joined.first, joined.middle, joined.last]).toEqual(["Ana Paula", "", ""]);
    expect(joined.notes.split("\n")).toEqual(["Also first name: Ana", "Also middle name: Paula", "Also last name: Lima", "Also saved as Ana"]);
  });

  it("keeps two addresses whose lines read alike, and two pages that differ by a capital", () => {
    const address = { type: "Home", poBox: "", extended: "", street: "", city: "", region: "", zip: "", country: "" };
    const one = { ...person("Ana"), addresses: [{ ...address, zip: "12" }], urls: [{ value: "https://a.example/Ana", type: "" }], notes: "Gate B" };
    const two = { ...person("Ana"), addresses: [{ ...address, poBox: "12" }], urls: [{ value: "https://a.example/ana", type: "" }], notes: "gate b" };
    const joined = joinContacts([one, two]);
    expect([joined.addresses.length, joined.urls.length, joined.notes]).toEqual([2, 2, "Gate B\ngate b"]);
  });
});
