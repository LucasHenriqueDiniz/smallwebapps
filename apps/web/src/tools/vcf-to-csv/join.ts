/** Making one contact of several, without losing anything any of them said. */
import { addressLine, type Address, type Contact, type Entry } from "./contact";
import { digitsOf, nameWords, samePhone } from "./duplicates";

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

const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const sameAddress = (a: Address, b: Address) => sameText(addressLine(a), addressLine(b));
const distinct = (texts: string[]) => [...new Map(texts.filter(Boolean).map((text) => [text.toLowerCase(), text])).values()];

/** What only one of them can hold: the first that says it wins, and the others go to the notes. */
const SINGLE = ["company", "department", "title", "nickname"] as const;
const NAME_PARTS = ["prefix", "first", "middle", "last", "suffix"] as const;

export function joinContacts(group: readonly Contact[]): Contact {
  // The fullest name first, so "Ana Paula Lima" wins over "Ana".
  const [main, ...others] = [...group].sort((a, b) => nameWords(b.name).length - nameWords(a.name).length);
  const joined: Contact = { ...main, phones: [], emails: [], urls: [], addresses: [], categories: distinct(group.flatMap(({ categories }) => categories)) };
  const extra: string[] = [];
  for (const contact of [main, ...others]) {
    addEntries(joined.phones, contact.phones, samePhone);
    addEntries(joined.emails, contact.emails, sameText);
    addEntries(joined.urls, contact.urls, sameText);
    joined.addresses.push(...contact.addresses.filter((address) => !joined.addresses.some((kept) => sameAddress(kept, address))));
    joined.birthday ||= contact.birthday;
    for (const key of SINGLE) {
      joined[key] ||= contact[key];
      if (contact[key] && !sameText(contact[key], joined[key])) extra.push(`Also ${key}: ${contact[key]}`);
    }
    if (nameWords(contact.name).join() !== nameWords(joined.name).join()) extra.push(`Also saved as ${contact.name}`);
    if (!NAME_PARTS.some((part) => joined[part])) Object.assign(joined, Object.fromEntries(NAME_PARTS.map((part) => [part, contact[part]])));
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
