/** One line of a vCard: an optional group, a name, its parameters and its value. */
import { decodeText } from "./text";

export type Property = { group: string; name: string; params: Record<string, string[]>; raw: string };

const ENCODINGS = /^(QUOTED-PRINTABLE|BASE64|B|8BIT|7BIT)$/i;

/** Cuts at a mark, leaving alone what stands between quotes. */
function outsideQuotes(text: string, mark: string): string[] {
  const parts: string[] = [];
  let [from, isQuoted] = [0, false];
  for (let at = 0; at < text.length; at++) {
    if (text[at] === '"') isQuoted = !isQuoted;
    if (isQuoted || text[at] !== mark) continue;
    parts.push(text.slice(from, at));
    from = at + 1;
  }
  parts.push(text.slice(from));
  return parts;
}

function addParam(params: Property["params"], param: string) {
  const equals = param.indexOf("=");
  // Version 2.1 writes TEL;CELL;PREF: and leaves out what the words are.
  const key = equals < 0 ? (ENCODINGS.test(param) ? "ENCODING" : "TYPE") : param.slice(0, equals).toUpperCase();
  const values = param.slice(equals + 1).replaceAll('"', "").split(",").filter(Boolean);
  params[key] = [...(params[key] ?? []), ...values];
}

export function parseProperty(line: string): Property | null {
  const [head, ...rest] = outsideQuotes(line, ":");
  if (rest.length === 0) return null;
  const [full, ...params] = outsideQuotes(head, ";");
  const dot = full.indexOf(".");
  const property: Property = { group: full.slice(0, Math.max(0, dot)).toUpperCase(), name: full.slice(dot + 1).trim().toUpperCase(), params: {}, raw: rest.join(":") };
  params.filter(Boolean).forEach((param) => addParam(property.params, param));
  return property.name ? property : null;
}

const has = ({ params }: Property, ...encodings: string[]) => (params.ENCODING ?? []).some((one) => encodings.includes(one.toUpperCase()));

/** The value as letters, still with its backslashes. */
export function valueOf(property: Property): string {
  let { raw } = property;
  if (has(property, "QUOTED-PRINTABLE")) raw = raw.replace(/=([0-9A-F]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  if (has(property, "BASE64", "B")) {
    try {
      raw = atob(raw.trim());
    } catch {
      return "";
    }
  }
  return decodeText(raw, property.params.CHARSET?.[0]).replace(/\r\n?/g, "\n");
}

export const unescape = (text: string) => text.replace(/\\([nN,;:\\])/g, (_, letter) => (letter === "n" || letter === "N" ? "\n" : letter));

/** The parts of a value, cut where the mark has no backslash before it. */
export function partsOf(value: string, mark = ";"): string[] {
  const parts = [""];
  for (let at = 0; at < value.length; at++) {
    if (value[at] === "\\" && at + 1 < value.length) parts[parts.length - 1] += value[at] + value[++at];
    else if (value[at] === mark) parts.push("");
    else parts[parts.length - 1] += value[at];
  }
  return parts.map((part) => unescape(part).trim());
}
