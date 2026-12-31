/** Making one contact of several, without losing anything any of them said. */
import type { Address, Contact, Entry } from "./contact";
import { nameWords } from "./duplicates";
import { digitsOf, samePhone } from "./phone";

function addEntries(into: Entry[], more: readonly Entry[], isSame: (a: string, b: string) => boolean) {
  for (const entry of more) {
    const at = into.findIndex(({ value }) => isSame(value, entry.value));
    if (at < 0) {
      into.push({ ...entry });
      continue;
    }
    const kept = into[at];
    // Of one number written twice, the longer way keeps the country and the area.
    const value = digitsOf(entry.value).length > digitsOf(kept.value).length ? entry.value : kept.value;
    into[at] = { value, type: kept.type || entry.type };
  }
}

const written = (text: string) => text.normalize("NFC").trim();
const sameText = (a: string, b: string) => written(a).toLowerCase() === written(b).toLowerCase();
/** The path of a web page can tell capitals apart. */
const samePage = (a: string, b: string) => a.trim() === b.trim();
const ADDRESS_PARTS = ["poBox", "extended", "street", "city", "region", "zip", "country"] as const;
const sameAddress = (a: Address, b: Address) => ADDRESS_PARTS.every((part) => sameText(a[part], b[part]));
const distinct = (texts: string[]) => [...new Set(texts.filter(Boolean))];

/** What only one of them can hold: the first that says it wins, and the others go to the notes. */
const SINGLE = ["company", "department", "title", "nickname", "birthday"] as const;
const NAME_PARTS = ["prefix", "first", "middle", "last", "suffix"] as const;
const LABELS: Partial<Record<(typeof SINGLE | typeof NAME_PARTS)[number], string>> = { first: "first name", middle: "middle name", last: "last name" };

const also = (key: (typeof SINGLE | typeof NAME_PARTS)[number], value: string) => `Also ${LABELS[key] ?? key}: ${value}`;

/**
 * Parts of two names that agree fill each other. If any disagrees, mixing them
 * would make a name nobody has, so the ones not taken are written down.
 */
function addName(joined: Contact, contact: Contact): string[] {
  const agree = NAME_PARTS.every((part) => !joined[part] || !contact[part] || sameText(joined[part], contact[part]));
  if (agree) {
    for (const part of NAME_PARTS) joined[part] ||= contact[part];
    return [];
  }
  return NAME_PARTS.filter((part) => contact[part] && !sameText(contact[part], joined[part])).map((part) => also(part, contact[part]));
}

export function joinContacts(group: readonly Contact[]): Contact {
  // The fullest name first, so "Ana Paula Lima" wins over "Ana".
  const [main, ...others] = [...group].sort((a, b) => nameWords(b.name).length - nameWords(a.name).length);
  const joined: Contact = { ...main, phones: [], emails: [], urls: [], addresses: [], categories: [...new Set(group.flatMap(({ categories }) => categories))] };
  const extra: string[] = [];
  for (const contact of [main, ...others]) {
    addEntries(joined.phones, contact.phones, samePhone);
    addEntries(joined.emails, contact.emails, sameText);
    addEntries(joined.urls, contact.urls, samePage);
    joined.addresses.push(...contact.addresses.filter((address) => !joined.addresses.some((kept) => sameAddress(kept, address))));
    for (const key of SINGLE) {
      joined[key] ||= contact[key];
      if (contact[key] && !sameText(contact[key], joined[key])) extra.push(also(key, contact[key]));
    }
    extra.push(...addName(joined, contact));
    if (!sameText(contact.name, joined.name)) extra.push(`Also saved as ${contact.name}`);
  }
  joined.notes = distinct([...group.map(({ notes }) => notes), ...extra]).join("\n");
  return joined;
}

/** The list with each group made into one, where its first member was. */
export function joinAll(contacts: readonly Contact[], groups: readonly number[][]): Contact[] {
  const first = new Map(groups.map((group) => [Math.min(...group), group]));
  const taken = new Set(groups.flat());
  return contacts.flatMap((contact, at) => {
    const group = first.get(at);
    if (group) return [joinContacts(group.map((member) => contacts[member]))];
    return taken.has(at) ? [] : [contact];
  });
}
