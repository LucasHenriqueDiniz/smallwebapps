/** The contacts as rows and columns, for Excel and for a plain CSV. */
import { asText, toCsv } from "@/lib/csv";
import { addressLine, type Contact } from "./contact";

type Column = { title: string; cell: (contact: Contact) => string };

const column = (title: string, cell: Column["cell"]): Column => ({ title, cell });

/** "Phone 1", "Phone 1 type", "Phone 2"... as many as the contact with the most of them needs. */
function repeated(contacts: readonly Contact[], title: string, list: (contact: Contact) => { value: string; type: string }[]): Column[] {
  const most = contacts.reduce((widest, contact) => Math.max(widest, list(contact).length), 0);
  return Array.from({ length: most }, (_, i) => [
    column(`${title} ${i + 1}`, (contact) => list(contact)[i]?.value ?? ""),
    column(`${title} ${i + 1} type`, (contact) => list(contact)[i]?.type ?? ""),
  ]).flat();
}

const columnsFor = (contacts: readonly Contact[]): Column[] => [
  column("First name", (c) => c.first),
  column("Middle name", (c) => c.middle),
  column("Last name", (c) => c.last),
  column("Prefix", (c) => c.prefix),
  column("Suffix", (c) => c.suffix),
  column("Nickname", (c) => c.nickname),
  column("Company", (c) => c.company),
  column("Department", (c) => c.department),
  column("Job title", (c) => c.title),
  ...repeated(contacts, "Phone", (c) => c.phones),
  ...repeated(contacts, "Email", (c) => c.emails),
  column("Birthday", (c) => c.birthday.replace(/^--/, "")),
  ...repeated(contacts, "Address", (c) => c.addresses.map((address) => ({ value: addressLine(address), type: address.type }))),
  ...repeated(contacts, "Website", (c) => c.urls),
  column("Categories", (c) => c.categories.join(", ")),
  column("Notes", (c) => c.notes),
];

/** A header and a row for each contact. A column nobody fills is not there, except the name. */
export function tableOf(contacts: readonly Contact[]): string[][] {
  const columns = [
    column("Name", (c) => c.name),
    ...columnsFor(contacts).filter(({ cell }) => contacts.some((contact) => cell(contact) !== "")),
  ];
  return [columns.map(({ title }) => title), ...contacts.map((contact) => columns.map(({ cell }) => cell(contact)))];
}

/** The columns of numbers, here and in the file for Outlook. */
const PHONE_TITLE = /^(Phone \d+|(.+ )?(Phone|Fax)( 2)?|Pager)$/;
/**
 * A number often begins with "+". To do more than sums, a formula has to call
 * something, or reach another sheet or program.
 */
const COULD_RUN = /^[=@\t\r]|^[+-].*([|!]|\p{L}[\p{L}\p{N}_.]*\s*\()/su;

const numberText = (cell: string) => (COULD_RUN.test(cell) ? `'${cell}` : cell);

/**
 * Formulas written by strangers are made into text. A number is left as it is,
 * also in the column where it stands for a name that was never typed.
 */
function defused(rows: string[][]): string[][] {
  const [header = [], ...body] = rows;
  const isPhone = header.map((title) => PHONE_TITLE.test(title));
  return [header.map(asText), ...body.map((row) => {
    const numbers = new Set(row.filter((_, i) => isPhone[i]));
    return row.map((cell, i) => (isPhone[i] || numbers.has(cell) ? numberText(cell) : asText(cell)));
  })];
}

/** With the mark that makes Excel read the accents. */
export const csvText = (rows: string[][]) => `\ufeff${toCsv(defused(rows))}\n`;
