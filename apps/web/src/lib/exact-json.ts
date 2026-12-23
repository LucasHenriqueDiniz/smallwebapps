/**
 * JSON that keeps long numbers. `JSON.parse` turns 12345678901234567890 into
 * 12345678901234567000, and a converter that writes that down corrupts an ID.
 *
 * `parseExactJson` holds such a number as a marked string; `stringifyExact` and
 * `exactText` write it back as it was typed. The mark starts with a private use
 * character, which no real document has a reason to contain.
 */
const MARK = "\uE000number:";
const MARKED = new RegExp(`"${MARK}([^"]+)"`, "g");
const STRING_OR_NUMBER = /"[^"\\]*(?:\\.[^"\\]*)*"|-?\d[\d.eE+-]*/g;

/** Up to 15 significant digits always survive a double. */
function survivesParsing(number: string): boolean {
  const digits = number.replace(/e.*/i, "").replace(/[-.]/g, "").replace(/^0+/, "");
  return digits.length <= 15 && Number.isFinite(Number(number));
}

export function parseExactJson(json: string): unknown {
  const value: unknown = JSON.parse(json); // first, so an error describes the text as it was typed
  const marked = json.replace(STRING_OR_NUMBER, (token) =>
    token.startsWith('"') || survivesParsing(token) ? token : `"${MARK}${token}"`,
  );
  return marked === json ? value : JSON.parse(marked);
}

export function stringifyExact(value: unknown, indent?: number): string {
  return JSON.stringify(value, null, indent)?.replace(MARKED, "$1");
}

/** A string, number or boolean from `parseExactJson` as plain text. */
export function exactText(value: unknown): string {
  const text = String(value);
  return text.startsWith(MARK) ? text.slice(MARK.length) : text;
}
