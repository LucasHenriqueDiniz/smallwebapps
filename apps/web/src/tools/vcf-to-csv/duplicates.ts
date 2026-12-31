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
import { digitsOf, ENOUGH_DIGITS, samePhone } from "./phone";

/** Words that make a son another person than the father. */
const GENERATIONS = /^(jr|junior|sr|senior|filho|neto|bisneto|sobrinho|ii|iii|iv)$/;

const emailOf = (email: string) => email.trim().toLowerCase();

/** In these alphabets a mark over a letter is an accent. In Thai, Hindi or Japanese it is another word. */
const ACCENTS = /([\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}])\p{M}+/gu;

export const nameWords = (name: string) =>
  name.toLowerCase().normalize("NFD").replace(ACCENTS, "$1").normalize("NFC").split(/[\s\p{P}\p{Cc}]+/u).filter(Boolean);

type Person = { words: string[]; phones: string[]; emails: string[]; birthday: string; generation: string };

function personOf({ name, suffix, phones, emails, birthday }: Contact): Person {
  const words = name === "No name" ? [] : nameWords(name);
  // A contact known only by its number or address has no name to compare.
  const isNamed = !phones.some(({ value }) => value === name) && !emails.some(({ value }) => value === name);
  return {
    words: isNamed ? words : [],
    phones: phones.map(({ value }) => value),
    emails: emails.map(({ value }) => emailOf(value)),
    birthday,
    generation: [...new Set([...words, ...nameWords(suffix)].filter((word) => GENERATIONS.test(word)))].sort().join(),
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
