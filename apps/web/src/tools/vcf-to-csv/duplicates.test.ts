import { describe, expect, it } from "vitest";
import { emptyContact, type Contact } from "./contact";
import { findDuplicates, samePhone } from "./duplicates";
import { joinAll, joinContacts } from "./join";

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
    expect(samePhone("(11) 98888-7777 ext. 4", "988887777")).toBe(true);
  });

  it("is not two numbers that only end alike in another area, or two short codes", () => {
    expect(samePhone("11 3333-4444", "21 3333-4444")).toBe(false);
    expect(samePhone("12345", "912345")).toBe(false);
    expect(samePhone("", "")).toBe(false);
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
