/** What each line of a card adds to a contact. */
import { birthdayOf, type Contact } from "./contact";
import { partsOf, unescape, valueOf, type Property } from "./property";

/** The words phones use for the kind of a number or an address, as people say them. */
const KINDS: Record<string, string> = { cell: "Mobile", iphone: "iPhone", home: "Home", work: "Work", main: "Main", pager: "Pager", other: "Other", school: "School" };

/** Apple writes its own names as _$!<Mobile>!$_ and the ones typed by hand as they are. */
export const plainLabel = (label: string) => label.replace(/^_\$!<(.*)>!\$_$/, "$1");

export function kindOfEntry(property: Property, label: string | undefined): string {
  if (label) return plainLabel(label);
  const types = (property.params.TYPE ?? []).map((type) => type.toLowerCase());
  const kind = types.map((type) => KINDS[type]).find(Boolean) ?? "";
  if (!types.includes("fax")) return kind;
  return kind ? `${kind} fax` : "Fax";
}

const addressed = (value: string) => value.replace(/^(tel|mailto):/i, "").replace(/;ext=/i, " ext. ").trim();

type Take = (contact: Contact, property: Property, value: string, type: string) => void;

const entry = (list: "phones" | "emails" | "urls"): Take => (contact, _, value, type) => {
  const text = list === "urls" ? unescape(value).trim() : addressed(unescape(value));
  if (text) contact[list].push({ value: text, type });
};

const addNote = (contact: Contact, note: string) => {
  contact.notes = [contact.notes, note].filter(Boolean).join("\n");
};

/** For what a contact holds one of. A card that says it twice keeps the first, and the other goes to the notes. */
function say(contact: Contact, key: "name" | "nickname" | "title" | "company" | "department" | "birthday", text: string) {
  if (!contact[key]) contact[key] = text;
  else if (text && text !== contact[key]) addNote(contact, `Also ${key}: ${text}`);
}

const oneText = (key: "name" | "nickname" | "title"): Take => (contact, _, value) => say(contact, key, unescape(value).trim());

/** The lines this reader carries over, by name. */
export const TAKES: Record<string, Take> = {
  FN: oneText("name"),
  NICKNAME: oneText("nickname"),
  TITLE: oneText("title"),
  TEL: entry("phones"),
  EMAIL: entry("emails"),
  URL: entry("urls"),
  N: (contact, _, value) => {
    const [last = "", first = "", middle = "", prefix = "", suffix = ""] = partsOf(value);
    Object.assign(contact, { last, first, middle, prefix, suffix });
  },
  ORG: (contact, _, value) => {
    const [company = "", ...departments] = partsOf(value);
    say(contact, "company", company);
    say(contact, "department", departments.filter(Boolean).join(", "));
  },
  ADR: (contact, _, value, type) => {
    const [poBox = "", extended = "", street = "", city = "", region = "", zip = "", country = ""] = partsOf(value);
    if (poBox || extended || street || city || region || zip || country) contact.addresses.push({ type, poBox, extended, street, city, region, zip, country });
  },
  BDAY: (contact, property, value) => {
    say(contact, "birthday", birthdayOf(unescape(value), "X-APPLE-OMIT-YEAR" in property.params));
  },
  NOTE: (contact, _, value) => {
    addNote(contact, unescape(value).trim());
  },
  CATEGORIES: (contact, _, value) => {
    contact.categories.push(...partsOf(value, ",").filter(Boolean));
  },
};

export const take = (contact: Contact, property: Property, label: string | undefined) =>
  TAKES[property.name](contact, property, valueOf(property), kindOfEntry(property, label));
