import { exactText } from "@/lib/exact-json";
import { escapeMarkup } from "@/lib/markup";

// The name characters of XML 1.0, minus two that parsers reject here: the colon,
// which marks a namespace prefix nothing declares, and everything past U+FFFF.
const NAME_START =
  "A-Z_a-z\\u{C0}-\\u{D6}\\u{D8}-\\u{F6}\\u{F8}-\\u{2FF}\\u{370}-\\u{37D}\\u{37F}-\\u{1FFF}\\u{200C}\\u{200D}" +
  "\\u{2070}-\\u{218F}\\u{2C00}-\\u{2FEF}\\u{3001}-\\u{D7FF}\\u{F900}-\\u{FDCF}\\u{FDF0}-\\u{FFFD}";
const STARTS_AS_NAME = new RegExp(`^[${NAME_START}]`, "u");
const NOT_IN_NAME = new RegExp(`[^${NAME_START}\\-.0-9\\u{B7}\\u{300}-\\u{36F}\\u{203F}\\u{2040}]`, "gu");

// Control characters and unpaired surrogates: XML 1.0 has no way to write them, not even as `&#0;`.
const NOT_IN_XML = /[^\t\n\r\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/gu;

function toXmlName(key: string): string {
  const name = key.replace(NOT_IN_NAME, "_");
  return STARTS_AS_NAME.test(name) ? name : `_${name}`;
}

/** One name per key, all different. A key that is already a valid name keeps it. */
function toXmlNames(keys: string[]): string[] {
  const taken = new Set(keys.filter((key) => toXmlName(key) === key));
  return keys.map((key) => {
    const name = toXmlName(key);
    if (name === key) return name;
    let unique = name;
    for (let n = 2; taken.has(unique); n++) unique = `${name}_${n}`;
    taken.add(unique);
    return unique;
  });
}

function toXmlText(value: string): string {
  // A parser reads a literal carriage return as a line feed.
  return escapeMarkup(value.replace(NOT_IN_XML, "\uFFFD")).replace(/\r/g, "&#13;");
}

function childrenOf(value: object): [name: string, child: unknown][] {
  // Only an array with no key of its own gets here: the whole document, or one inside another array.
  if (Array.isArray(value)) return value.map((item) => ["item", item]);

  const names = toXmlNames(Object.keys(value));
  return Object.values(value).flatMap((child: unknown, index): [string, unknown][] =>
    Array.isArray(child) ? child.map((item) => [names[index], item]) : [[names[index], child]],
  );
}

function toElement(name: string, value: unknown, indent: string, pad: string): string {
  if (value === null) return `${pad}<${name}/>`;
  if (typeof value !== "object") return `${pad}<${name}>${toXmlText(exactText(value))}</${name}>`;

  const children = childrenOf(value);
  if (children.length === 0) return `${pad}<${name}/>`;
  const lines = children.map(([childName, child]) => toElement(childName, child, indent, pad + indent));
  return `${pad}<${name}>\n${lines.join("\n")}\n${pad}</${name}>`;
}

/** `value` comes from `parseExactJson`. The result is well formed whatever its keys and strings hold. */
export function jsonToXml(value: unknown, rootName: string, indent = "  "): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n${toElement(toXmlName(rootName || "root"), value, indent, "")}`;
}
