/** A person as this tool holds them, whatever version wrote the card. */
export type Entry = { value: string; type: string };

export type Address = { type: string; poBox: string; extended: string; street: string; city: string; region: string; zip: string; country: string };

export type Contact = {
  name: string;
  prefix: string;
  first: string;
  middle: string;
  last: string;
  suffix: string;
  nickname: string;
  company: string;
  department: string;
  title: string;
  phones: Entry[];
  emails: Entry[];
  addresses: Address[];
  urls: Entry[];
  /** "1990-04-01", "--04-01" when the year is not known, or the words of the card. */
  birthday: string;
  notes: string;
  categories: string[];
};

export const emptyContact = (): Contact => ({
  name: "", prefix: "", first: "", middle: "", last: "", suffix: "", nickname: "", company: "", department: "", title: "",
  phones: [], emails: [], addresses: [], urls: [], birthday: "", notes: "", categories: [],
});

export const addressLine = ({ poBox, extended, street, city, region, zip, country }: Address) =>
  [poBox, extended, street, city, region, zip, country].map((part) => part.replaceAll("\n", ", ")).filter(Boolean).join(", ");

/** Apple writes this year when the person gave none. */
const NO_YEAR = "1604";

export function birthdayOf(value: string, omitsYear = false): string {
  const date = value.trim().match(/^(\d{4}|--)-?(\d{2})-?(\d{2})(T.*)?$/);
  if (!date) return value.trim();
  const [, year, month, day] = date;
  return year === "--" || year === NO_YEAR || omitsYear ? `--${month}-${day}` : `${year}-${month}-${day}`;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "1 April 1990", for reading. */
export function sayBirthday(birthday: string): string {
  const date = birthday.match(/^(\d{4}|-)-(\d{2})-(\d{2})$/);
  if (!date) return birthday;
  const [, year, month, day] = date;
  return `${Number(day)} ${MONTHS[Number(month) - 1] ?? month}${year === "-" ? "" : ` ${year}`}`;
}
