/**
 * The CSV that Outlook imports. Its columns are fixed, so what has no column of
 * its own goes to Notes.
 */
import { addressLine, sayBirthday, type Address, type Contact } from "./contact";

/** Line 1 of Microsoft's own sample file, linked from https://support.microsoft.com/en-us/office/4518d70d-8fe9-46ad-94fa-1494247193c7 */
export const OUTLOOK_HEADER =
  "Title,First Name,Middle Name,Last Name,Suffix,Company,Department,Job Title,Business Street,Business Street 2,Business Street 3,Business City,Business State,Business Postal Code,Business Country/Region,Home Street,Home Street 2,Home Street 3,Home City,Home State,Home Postal Code,Home Country/Region,Other Street,Other Street 2,Other Street 3,Other City,Other State,Other Postal Code,Other Country/Region,Assistant's Phone,Business Fax,Business Phone,Business Phone 2,Callback,Car Phone,Company Main Phone,Home Fax,Home Phone,Home Phone 2,ISDN,Mobile Phone,Other Fax,Other Phone,Pager,Primary Phone,Radio Phone,TTY/TDD Phone,Telex,Account,Anniversary,Assistant's Name,Billing Information,Birthday,Business Address PO Box,Categories,Children,Directory Server,E-mail Address,E-mail Type,E-mail Display Name,E-mail 2 Address,E-mail 2 Type,E-mail 2 Display Name,E-mail 3 Address,E-mail 3 Type,E-mail 3 Display Name,Gender,Government ID Number,Hobby,Home Address PO Box,Initials,Internet Free Busy,Keywords,Language,Location,Manager's Name,Mileage,Notes,Office Location,Organizational ID Number,Other Address PO Box,Priority,Private,Profession,Referred By,Sensitivity,Spouse,User 1,User 2,User 3,User 4,Web Page".split(",");

/** The columns each kind of number may go to, in the order to try them. */
const PHONE_COLUMNS: Record<string, string[]> = {
  Mobile: ["Mobile Phone"],
  iPhone: ["Mobile Phone"],
  Work: ["Business Phone", "Business Phone 2"],
  Home: ["Home Phone", "Home Phone 2"],
  Main: ["Company Main Phone"],
  Pager: ["Pager"],
  Fax: ["Other Fax"],
  "Work fax": ["Business Fax"],
  "Home fax": ["Home Fax"],
};
/** For a number with no kind, and for a second mobile or a third home. */
const SPARE_PHONES = ["Other Phone", "Primary Phone"];
const EMAIL_COLUMNS = ["E-mail Address", "E-mail 2 Address", "E-mail 3 Address"];
const ADDRESS_PREFIXES: Record<string, string> = { Work: "Business", Home: "Home" };

type Row = Map<string, string>;

/** Puts a value in the first of these columns that is free, and says whether there was one. */
function place(row: Row, columns: readonly string[], value: string): boolean {
  const free = columns.find((column) => !row.has(column));
  if (free) row.set(free, value);
  return Boolean(free);
}

function placeAddress(row: Row, address: Address): boolean {
  const prefix = ADDRESS_PREFIXES[address.type] ?? "Other";
  if (row.has(`${prefix} Street`) || row.has(`${prefix} City`) || row.has(`${prefix} Country/Region`)) return false;
  const columns = {
    Street: address.street, "Street 2": address.extended, City: address.city,
    State: address.region, "Postal Code": address.zip, "Country/Region": address.country,
  };
  Object.entries(columns).forEach(([column, value]) => value && row.set(`${prefix} ${column}`, value));
  if (address.poBox) row.set(`${prefix} Address PO Box`, address.poBox);
  return true;
}

/** Month, day and year, as the sample writes it. */
const usDate = (birthday: string) => birthday.replace(/^(\d{4})-(\d{2})-(\d{2})$/, (_, year, month, day) => `${Number(month)}/${Number(day)}/${year}`);

const labelled = (label: string, value: string) => `${label || "Other"}: ${value}`;

function names(row: Row, contact: Contact) {
  const { prefix, first, middle, last, suffix } = contact;
  const parts = { Title: prefix, "First Name": first, "Middle Name": middle, "Last Name": last, Suffix: suffix };
  // With no parts, the whole name is the only one there is.
  const given = [first, middle, last].some(Boolean) ? parts : { ...parts, "First Name": contact.name };
  Object.entries(given).forEach(([column, value]) => value && row.set(column, value));
}

function rowOf(contact: Contact): Row {
  const row: Row = new Map();
  const rest: string[] = [];
  names(row, contact);
  const texts = { Company: contact.company, Department: contact.department, "Job Title": contact.title, Categories: contact.categories.join(";") };
  Object.entries(texts).forEach(([column, value]) => value && row.set(column, value));
  for (const { value, type } of contact.phones) {
    if (!place(row, [...(PHONE_COLUMNS[type] ?? []), ...SPARE_PHONES], value)) rest.push(labelled(type || "Phone", value));
  }
  for (const { value, type } of contact.emails) if (!place(row, EMAIL_COLUMNS, value)) rest.push(labelled(type || "Email", value));
  for (const address of contact.addresses) if (!placeAddress(row, address)) rest.push(labelled(`${address.type} address`.trim(), addressLine(address)));
  for (const { value } of contact.urls) if (!place(row, ["Web Page"], value)) rest.push(labelled("Website", value));
  if (contact.nickname) rest.push(labelled("Nickname", contact.nickname));
  // Outlook wants a year. A day without one, or written in words, is kept as a note.
  if (/^\d{4}-\d{2}-\d{2}$/.test(contact.birthday)) row.set("Birthday", usDate(contact.birthday));
  else if (contact.birthday) rest.push(labelled("Birthday", sayBirthday(contact.birthday)));
  const notes = [contact.notes, ...rest].filter(Boolean).join("\n");
  if (notes) row.set("Notes", notes);
  return row;
}

export const outlookRows = (contacts: readonly Contact[]) => [
  [...OUTLOOK_HEADER],
  ...contacts.map((contact) => {
    const row = rowOf(contact);
    return OUTLOOK_HEADER.map((column) => row.get(column) ?? "");
  }),
];
