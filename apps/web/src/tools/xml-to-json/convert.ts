export type XmlToJsonOptions = { ignoreAttributes: boolean; parseNumbers: boolean };

/** What the page starts with. XML has no types, so a number is a guess the visitor asks for. */
export const DEFAULT_OPTIONS: XmlToJsonOptions = { ignoreAttributes: false, parseNumbers: false };

// Only plain decimals become numbers, and only when every digit survives. These
// stay text: 01310, +5511987654321, 12E5, 0x1F and integers past 2^53.
const NUMBER_RULES = { leadingZeros: false, hex: false, eNotation: false, skipLike: /^\+/ };

const SELF_CLOSING_TAG = /<([^\s<>/!?]+)((?:"[^"]*"|'[^']*'|[^"'<>])*?)\/>/g;

/** Throws with the line when `xml` is not well formed. The parser alone would close or drop tags by guessing. */
export async function xmlToJson(xml: string, { ignoreAttributes, parseNumbers }: XmlToJsonOptions): Promise<string> {
  const { XMLParser, XMLValidator } = await import("fast-xml-parser");

  // The validator does not see a self-closing tag as a root and accepts
  // `<a/><b/>`, so it also gets the text with each one written as a pair.
  for (const text of [xml, xml.replace(SELF_CLOSING_TAG, "<$1$2></$1>")]) {
    const result = XMLValidator.validate(text);
    if (result !== true) throw new Error(`Line ${result.err.line}: ${result.err.msg}`);
  }

  const parser = new XMLParser({
    ignoreAttributes,
    attributeNamePrefix: "@_",
    parseAttributeValue: parseNumbers,
    parseTagValue: parseNumbers,
    numberParseOptions: NUMBER_RULES,
  });
  return JSON.stringify(parser.parse(xml), null, 2);
}
