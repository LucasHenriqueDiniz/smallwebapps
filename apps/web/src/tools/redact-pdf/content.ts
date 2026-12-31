/**
 * Reading the drawing instructions of a page, only as far as this tool needs:
 * which resources they name, what they draw, and what words they carry that
 * are not drawn.
 */
import { PDFHexString, PDFString } from "pdf-lib";

export type Operation = { op: string; args: (number | string)[] };

/** One letter a byte. `TextDecoder("latin1")` is not that: it reads 32 of the bytes as other letters. */
export function latin1(bytes: Uint8Array): string {
  let text = "";
  for (let at = 0; at < bytes.length; at += 8192) text += String.fromCharCode(...bytes.subarray(at, at + 8192));
  return text;
}
const unescaped = (name: string) => name.replace(/#([0-9a-fA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));

/**
 * Every name written anywhere, inside a text too. Too many only keeps something
 * the page does not draw. One too few would break the page.
 */
export const namesIn = (bytes: Uint8Array): Set<string> =>
  new Set(Array.from(latin1(bytes).matchAll(/\/([^\s\0()<>[\]{}/%]*)/g), ([, name]) => unescaped(name)));

const TOKEN = /[\s\0]+|%[^\r\n]*|<<|>>|<[^>]*>|[[\]{}]|\/[^\s\0()<>[\]{}/%]*|\(|[^\s\0()<>[\]{}/%]+|./y;
/** Where the picture written inside the instructions ends. */
const IMAGE_END = /[\s\0]EI(?=[\s\0/<[(%]|$)/g;

function afterString(text: string, from: number): number {
  let depth = 1;
  let at = from;
  for (; at < text.length && depth > 0; at++) {
    if (text[at] === "\\") at++;
    else if (text[at] === "(") depth++;
    else if (text[at] === ")") depth--;
  }
  return at;
}

export function* operations(bytes: Uint8Array): Generator<Operation> {
  const text = latin1(bytes);
  let args: Operation["args"] = [];
  for (let at = 0; at < text.length; ) {
    TOKEN.lastIndex = at;
    const token = TOKEN.exec(text)![0];
    at += token.length;
    if (token === "(") at = afterString(text, at);
    else if (token[0] === "/") args.push(unescaped(token));
    else if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(token)) args.push(Number(token));
    else if (/^[A-Za-z'"]/.test(token)) {
      yield { op: token, args };
      args = [];
      if (token === "ID") {
        IMAGE_END.lastIndex = at;
        at = IMAGE_END.exec(text) ? IMAGE_END.lastIndex : text.length;
      }
    }
  }
}

const SPOKEN = /\/(?:ActualText|Alt|E)[\s\0]*(\((?:\\[\s\S]|[^\\()]|\((?:\\[\s\S]|[^\\()])*\))*\)|<[0-9A-Fa-f\s]*>)/g;
const COMMENT = /%([^\r\n]*)/g;

const said = (value: string) => (value.startsWith("(") ? PDFString.of(value.slice(1, -1)) : PDFHexString.of(value.slice(1, -1).replace(/\s/g, ""))).decodeText();

/** Words that ride along without being drawn: the ones for screen readers, and comments. */
export function unseenWords(bytes: Uint8Array): string[] {
  const text = latin1(bytes);
  return [...Array.from(text.matchAll(SPOKEN), ([, value]) => said(value)), ...Array.from(text.matchAll(COMMENT), ([, comment]) => comment)];
}
