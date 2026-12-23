export type XmlToJsonOptions = { ignoreAttributes: boolean; parseNumbers: boolean };

/** What the page starts with. XML has no types, so a number is a guess the visitor asks for. */
export const DEFAULT_OPTIONS: XmlToJsonOptions = { ignoreAttributes: false, parseNumbers: false };

// Only plain decimals become numbers, and only when every digit survives. These
// stay text: 01310, +5511987654321, 12E5, 0x1F and integers past 2^53.
const NUMBER_RULES = { leadingZeros: false, hex: false, eNotation: false, skipLike: /^\+/ };

const SELF_CLOSING_TAG = /<([^\s<>/!?]+)((?:"[^"]*"|'[^']*'|[^"'<>])*?)\/>/g;

function describeError({ code, msg, line }: { code: string; msg: string; line: number }, skippedLines: number): string {
  // Two or more tags left open come as a JSON list of names, always on line 1.
  if (code === "InvalidXml" && msg.startsWith("Invalid '[")) {
    return `Tags left open: ${[...msg.matchAll(/"([^"]+)"/g)].map(([, name]) => name).join(", ")}.`;
  }
  return `Line ${line + skippedLines}: ${msg}`;
}

/** Throws with the line when `xml` is not well formed. The parser alone would close or drop tags by guessing. */
export async function xmlToJson(input: string, { ignoreAttributes, parseNumbers }: XmlToJsonOptions): Promise<string> {
  const { XMLParser, XMLValidator } = await import("fast-xml-parser");

  // A blank line pasted above the declaration is not worth refusing the file for.
  const xml = input.trimStart();
  const skippedLines = input.slice(0, input.length - xml.length).split("\n").length - 1;

  // The validator does not see a self-closing tag as a root and accepts
  // `<a/><b/>`, so it also gets the text with each one written as a pair.
  for (const text of [xml, xml.replace(SELF_CLOSING_TAG, "<$1$2></$1>")]) {
    const result = XMLValidator.validate(text);
    if (result !== true) throw new Error(describeError(result.err, skippedLines));
  }

  const parser = new XMLParser({
    ignoreAttributes,
    attributeNamePrefix: "@_",
    parseAttributeValue: parseNumbers,
    parseTagValue: parseNumbers,
    numberParseOptions: NUMBER_RULES,
    htmlEntities: true, // also what makes it read &#233;
  });
  return JSON.stringify(parser.parse(xml), null, 2);
}
