/**
 * Which contacts are likely the same person. Never certain, so they are only
 * proposed, and the rule leans to leaving two apart:
 *
 * - the same phone (the last 8 digits or more) or the same email, together with
 *   a name that matches or is contained in the other;
 * - or exactly the same name, with no phone or email that says otherwise.
 *
 * A shared number alone is never enough: families and companies share landlines.
 */
import type { Contact } from "./contact";

const ENOUGH_DIGITS = 8;
/** Words that make a son another person than the father. */
const GENERATIONS = /^(jr|junior|sr|senior|filho|neto|bisneto|sobrinho|ii|iii|iv)$/;

/** The digits without the zeros that are dialled before them. */
export const digitsOf = (phone: string) => phone.split(/ext\.?/i)[0].replace(/\D/g, "").replace(/^0+/, "");

/** +55 11 98888-7777 and 011988887777 are one number: the shorter is the end of the longer. */
export function samePhone(one: string, other: string): boolean {
  const [shorter, longer] = [digitsOf(one), digitsOf(other)].sort((a, b) => a.length - b.length);
  if (shorter.length < ENOUGH_DIGITS) return shorter !== "" && shorter === longer;
  return longer.endsWith(shorter);
}

const emailOf = (email: string) => email.trim().toLowerCase();

export const nameWords = (name: string) =>
  name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

type Person = { words: string[]; phones: string[]; emails: string[]; birthday: string; generation: string };

function personOf({ name, phones, emails, birthday }: Contact): Person {
  const words = name === "No name" ? [] : nameWords(name);
  // A contact known only by its number or address has no name to compare.
  const isNamed = !phones.some(({ value }) => value === name) && !emails.some(({ value }) => value === name);
  return {
    words: isNamed ? words : [],
    phones: phones.map(({ value }) => value),
    emails: emails.map(({ value }) => emailOf(value)),
    birthday,
    generation: words.filter((word) => GENERATIONS.test(word)).join(),
  };
}

const sharesPhone = (a: Person, b: Person) => a.phones.some((phone) => b.phones.some((other) => samePhone(phone, other)));
const sharesEmail = (a: Person, b: Person) => a.emails.some((email) => b.emails.includes(email));
const within = (some: string[], all: string[]) => some.every((word) => all.includes(word));

function isSame(a: Person, b: Person): boolean {
  if (a.generation !== b.generation || (a.birthday && b.birthday && a.birthday !== b.birthday)) return false;
  const [shorter, longer] = a.words.length <= b.words.length ? [a, b] : [b, a];
  const isNameless = longer.words.length === 0;
  if (!isNameless && (shorter.words.length === 0 || !within(shorter.words, longer.words))) return false;
  if (sharesPhone(a, b) || sharesEmail(a, b)) return true;
  const isSameName = !isNameless && shorter.words.join(" ") === longer.words.join(" ");
  const conflicts = (a.phones.length > 0 && b.phones.length > 0) || (a.emails.length > 0 && b.emails.length > 0);
  return isSameName && !conflicts;
}

/** What two contacts must have in common to be worth comparing at all. */
const keysOf = ({ words, phones, emails }: Person) => [
  ...phones.map((phone) => `p${digitsOf(phone).slice(-ENOUGH_DIGITS)}`),
  ...emails.map((email) => `e${email}`),
  ...(words.length > 0 ? [`n${words.join(" ")}`] : []),
];

/**
 * Groups of two or more, as positions in the list. A contact joins a group only
 * if it matches everybody in it, so one shared number cannot chain strangers.
 */
export function findDuplicates(contacts: readonly Contact[]): number[][] {
  const people = contacts.map(personOf);
  const seen = new Map<string, number[]>();
  const groups: number[][] = [];
  const groupOf = new Map<number, number[]>();
  people.forEach((person, at) => {
    const keys = keysOf(person);
    const near = [...new Set(keys.flatMap((key) => seen.get(key) ?? []))];
    for (const other of near) {
      const group = groupOf.get(other) ?? [other];
      if (!group.every((member) => isSame(person, people[member]))) continue;
      if (group.length === 1) groups.push(group);
      group.push(at);
      groupOf.set(other, group).set(at, group);
      break;
    }
    keys.forEach((key) => (seen.get(key) ?? seen.set(key, []).get(key)!).push(at));
  });
  return groups;
}
