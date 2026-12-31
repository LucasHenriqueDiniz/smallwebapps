/**
 * Whether two numbers, as they were typed, dial the same thing. A number that is
 * taken for another is dropped when contacts are joined, so in doubt they are two.
 */
export const ENOUGH_DIGITS = 8;

/** What a number is written with. Anything else, and all that follows it, is something more to dial or to know. */
const PARTS = /^([^\d+*#(]*)([\d\s+*#().\/\p{Pd}]*)(.*)$/su;
/** The words for an extension, which all mean the same. A pause or a comma does not: it is kept as typed. */
const EXTENSION = /^;?(extension|ext\.?=?|extn\.?|x|ramal)/;

type Dialled = { digits: string; isCode: boolean; isAbroad: boolean; more: string };

function dialled(phone: string): Dialled {
  // Phones wrap a number in marks that are not seen, to keep it from running backwards.
  const plain = phone.normalize("NFKC").replace(/\p{Cf}/gu, "").trim().toLowerCase();
  const [, before, number, after] = plain.match(PARTS)!;
  const isCode = /[*#]/.test(number);
  const isAbroad = !isCode && /^\(?(\+|00)/.test(number);
  // "+44 (0)20": the zero is dialled only from inside the country.
  const written = isAbroad ? number.replace("(0)", "") : number;
  const more = `${before}|${after.replace(EXTENSION, "x")}`.replace(/[\s.:]/g, "");
  return { digits: written.replace(isCode ? /[^\d*#]/g : /\D/g, ""), isCode, isAbroad, more };
}

const withoutZeros = (digits: string) => digits.replace(/^0+/, "");

/** The digits of the number itself, without the zeros that are dialled before them. */
export const digitsOf = (phone: string) => withoutZeros(dialled(phone).digits.replace(/\D/g, ""));

/** +55 11 98888-7777 and 011988887777 are one number: the shorter is the end of the longer. */
export function samePhone(one: string, other: string): boolean {
  const [a, b] = [dialled(one), dialled(other)];
  if (a.more !== b.more) return false;
  // A code, or a short number, is the same only digit by digit, zeros and all.
  const [shorter, longer] = [withoutZeros(a.digits), withoutZeros(b.digits)].sort((x, y) => x.length - y.length);
  if (a.isCode || b.isCode || shorter.length < ENOUGH_DIGITS) return a.digits === b.digits && (a.digits !== "" || a.more !== "|");
  // With two country codes, one number ending like another says nothing.
  if (a.isAbroad && b.isAbroad) return shorter === longer;
  return longer.endsWith(shorter);
}
