/**
 * JSON that keeps long numbers. `JSON.parse` turns 12345678901234567890 into
 * 12345678901234567000, and a converter that writes that down corrupts an ID.
 *
 * `parseExactJson` holds such a number as a marked string; the functions below it
 * write it back as it was typed. The mark starts with a private use character,
 * which no real document has a reason to contain.
 */
const MARK = "\uE000number:";
const MARKED = new RegExp(`(["']?)${MARK}([-+.\\deE]+)\\1(:?)`, "g");
const JSON_NUMBER = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/;
const STRING_OR_NUMBER = /"[^"\\]*(?:\\.[^"\\]*)*"|-?\d[\d.eE+-]*/g;

/** Up to 15 significant digits survive a double, within the range it covers in full. */
function survivesParsing(number: string): boolean {
  const digits = number.replace(/e.*/i, "").replace(/[-.]/g, "").replace(/^0+/, "");
  const size = Math.abs(Number(number));
  return digits === "" || (digits.length <= 15 && size > 2.3e-308 && size < Infinity);
}

/** The marked string for a number that would lose digits, null for any other text. */
export function keepLongNumber(text: string): string | null {
  return JSON_NUMBER.test(text) && !survivesParsing(text) ? MARK + text : null;
}

export function parseExactJson(json: string): unknown {
  const value: unknown = JSON.parse(json); // first, so an error describes the text as it was typed
  const marked = json.replace(STRING_OR_NUMBER, (token) => {
    const kept = token.startsWith('"') ? null : keepLongNumber(token);
    return kept === null ? token : `"${kept}"`;
  });
  return marked === json ? value : JSON.parse(marked);
}

/** Output that went through a serializer, with the marked strings turned back into numbers. */
export function unmarkNumbers(text: string): string {
  // A colon follows a key, which stays a string. YAML allows a number there and JSON does not.
  return text.replace(MARKED, (_, quote, number, colon) => (colon ? quote + number + quote + colon : number));
}

/** Like `JSON.stringify`, undefined for undefined. */
export function stringifyExact(value: unknown, indent?: number): string {
  const json: string | undefined = JSON.stringify(value, null, indent);
  return json && unmarkNumbers(json);
}

/** A string, number or boolean from `parseExactJson` as plain text. */
export function exactText(value: unknown): string {
  const text = String(value);
  return text.startsWith(MARK) ? text.slice(MARK.length) : text;
}
