import { addressLine, type Contact } from "./contact";
import { nameWords } from "./duplicates";
import { digitsOf } from "./phone";

/** Words without accents, or a number typed in any way. */
export function search(contacts: readonly Contact[], query: string): readonly Contact[] {
  const words = nameWords(query);
  if (words.length === 0) return contacts;
  const digits = /^[\d\s()+.-]+$/.test(query) ? digitsOf(query) : "";
  return contacts.filter((contact) => {
    if (digits && contact.phones.some(({ value }) => digitsOf(value).includes(digits))) return true;
    const { name, nickname, company, emails, addresses, notes } = contact;
    const text = nameWords([name, nickname, company, ...emails.map(({ value }) => value), ...addresses.map(addressLine), notes].join(" ")).join(" ");
    return words.every((word) => text.includes(word));
  });
}
