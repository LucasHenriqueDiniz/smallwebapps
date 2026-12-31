/** Reading vCard 2.1, 3.0 and 4.0, many cards to a file. */
import { emptyContact, type Contact } from "./contact";
import { take, TAKES } from "./fields";
import { unfold } from "./lines";
import { parseProperty, valueOf, type Property } from "./property";
import { fileText } from "./text";

export type Reading = {
  contacts: Contact[];
  /** Pictures of people, which a table has no room for. */
  photos: number;
  /** Lines that were not carried over, counted by their name. */
  leftOut: Record<string, number>;
};

/** Say how the file is built, or repeat what another line says. */
const SILENT = new Set(["BEGIN", "END", "VERSION", "PRODID", "REV", "UID", "X-ABLABEL", "X-ABADR", "X-ABUID", "X-ABSHOWAS"]);

const isCardEdge = (property: Property, name: "BEGIN" | "END") => property.name === name && property.raw.trim().toUpperCase() === "VCARD";

function named(contact: Contact): Contact | null {
  const { prefix, first, middle, last, suffix } = contact;
  const fromParts = [prefix, first, middle, last, suffix].filter(Boolean).join(" ");
  contact.name ||= fromParts || contact.company || contact.emails[0]?.value || contact.phones[0]?.value || "";
  const holds = Object.values(contact).some((value) => value.length > 0);
  contact.name ||= "No name";
  return holds ? contact : null;
}

/** The labels of a card may come after the lines they name, so the card is read at its end. */
function contactOf(card: Property[], reading: Reading): Contact | null {
  const labels = new Map(card.filter(({ name }) => name === "X-ABLABEL").map((property) => [property.group, valueOf(property).trim()]));
  const contact = emptyContact();
  for (const property of card) {
    if (property.name === "PHOTO") reading.photos++;
    else if (property.name in TAKES) take(contact, property, property.group ? labels.get(property.group) : undefined);
    else if (!SILENT.has(property.name)) reading.leftOut[property.name] = (reading.leftOut[property.name] ?? 0) + 1;
  }
  return named(contact);
}

/** Null when there is no card in it at all. */
export function readVcards(bytes: Uint8Array): Reading | null {
  const reading: Reading = { contacts: [], photos: 0, leftOut: {} };
  let card: Property[] | null = null;
  let [depth, cards] = [0, 0];
  let isAgentNext = false;
  const close = () => {
    const contact = card && contactOf(card, reading);
    if (contact) reading.contacts.push(contact);
    card = null;
  };
  for (const line of unfold(fileText(bytes))) {
    const property = parseProperty(line);
    if (!property) continue;
    if (isCardEdge(property, "BEGIN")) {
      // A card of somebody's assistant sits inside theirs, in 2.1. Any other BEGIN means the last END was left out.
      if (card && (isAgentNext || depth > 0)) depth++;
      else {
        close();
        card = [];
        cards++;
      }
    } else if (isCardEdge(property, "END")) {
      if (depth > 0) depth--;
      else close();
    } else if (depth === 0) card?.push(property);
    isAgentNext = property.name === "AGENT" && property.raw.trim() === "";
  }
  close();
  return cards > 0 ? reading : null;
}
