/**
 * Outlook often keeps a body only as RTF. Usually that RTF carries the original
 * HTML inside it (MS-OXRTFEX), which is taken out here; if not, its words are.
 */
import { decompressRTF } from "@kenjiuno/decompressrtf";
import { decodeText, labelOfCodepage } from "./codepage";

export type RtfBody = { html: string | null; text: string | null };

/** Groups whose words are not part of the body. */
const HIDDEN = new Set(["fonttbl", "colortbl", "stylesheet", "info", "pict", "object", "objdata", "header", "headerl", "headerr", "footer", "footerl", "footerr", "listtable", "listoverridetable", "revtbl", "generator", "themedata", "datastore", "latentstyles", "colorschememapping", "xmlnstbl", "rsidtbl", "mmathPr", "mhtmltag"]);
const SYMBOLS: Record<string, string> = { par: "\n", line: "\n", sect: "\n", row: "\n", tab: "\t", cell: "\t", emdash: "—", endash: "–", bullet: "•", lquote: "‘", rquote: "’", ldblquote: "“", rdblquote: "”", emspace: " ", enspace: " " };
/** The \fcharset numbers of a font, as code pages. */
const CHARSETS: Record<number, number> = { 0: 1252, 77: 10000, 128: 932, 129: 949, 134: 936, 136: 950, 161: 1253, 162: 1254, 163: 1258, 177: 1255, 178: 1256, 186: 1257, 204: 1251, 222: 874, 238: 1250 };

type Group = { isHidden: boolean; isMuted: boolean; skipAfterUnicode: number; font: number | null; isFontTable: boolean };
const TOKEN = /\\'([0-9a-fA-F]{2})|\\([a-zA-Z]{1,32})(-?\d{1,10})? ?|\\([^a-zA-Z'])|([{}])|[\r\n]+|([^\\{}\r\n]+)/g;

export function readRtf(rtf: string): RtfBody {
  const isHtml = /\\fromhtml1\b/.test(rtf.slice(0, 2000));
  const fonts = new Map<number, number>();
  const groups: Group[] = [];
  let group: Group = { isHidden: false, isMuted: false, skipAfterUnicode: 1, font: null, isFontTable: false };
  let codepage = 1252;
  let out = "";
  let pending: number[] = [];
  let skip = 0;
  let isStarred = false;
  let tableFont = 0;

  const flush = () => {
    if (pending.length === 0) return;
    out += decodeText(Uint8Array.from(pending), labelOfCodepage((group.font !== null && fonts.get(group.font)) || codepage));
    pending = [];
  };
  const emit = (text: string) => {
    if (group.isHidden || group.isMuted) return;
    flush();
    out += text;
  };

  TOKEN.lastIndex = 0;
  for (let match = TOKEN.exec(rtf); match; match = TOKEN.exec(rtf)) {
    const [, hex, word, number, symbol, brace, plain] = match;
    const value = number === undefined ? null : Number(number);
    if (brace) {
      flush();
      if (brace === "{") {
        groups.push(group);
        group = { ...group };
      } else group = groups.pop() ?? group;
      isStarred = false;
      skip = 0;
    } else if (hex) {
      if (skip > 0) skip--;
      else if (!group.isHidden && !group.isMuted) pending.push(Number.parseInt(hex, 16));
    } else if (word) {
      if (skip > 0) { skip--; continue; }
      if (word === "bin") TOKEN.lastIndex += Math.max(0, value ?? 0);
      else if (word === "htmltag") { flush(); group.isHidden = !isHtml; }
      else if (isStarred || HIDDEN.has(word)) { flush(); group.isHidden = true; group.isFontTable = word === "fonttbl"; }
      else if (word === "htmlrtf") { flush(); group.isMuted = isHtml && value !== 0; }
      else if (word === "uc") group.skipAfterUnicode = value ?? 1;
      else if (word === "u" && value !== null) { emit(String.fromCharCode(value < 0 ? value + 65536 : value)); skip = group.skipAfterUnicode; }
      else if (word === "ansicpg" && value) codepage = value;
      else if (word === "f" && value !== null) { flush(); if (group.isFontTable) tableFont = value; else group.font = value; }
      else if (word === "fcharset" && group.isFontTable && value !== null && CHARSETS[value]) fonts.set(tableFont, CHARSETS[value]);
      else if (word in SYMBOLS) emit(SYMBOLS[word]);
      isStarred = false;
    } else if (symbol) {
      if (symbol === "*") { isStarred = true; continue; }
      if (skip > 0) { skip--; continue; }
      if (symbol === "~") emit("\u00a0");
      else if (symbol === "_") emit("-");
      else if ("{}\\".includes(symbol)) emit(symbol);
      else if (symbol === "\n" || symbol === "\r") emit("\n");
    } else if (plain) {
      const kept = plain.slice(skip);
      skip = Math.max(0, skip - plain.length);
      if (kept) emit(kept);
    }
  }
  flush();
  const body = out.replace(/\u0000+$/, "");
  return isHtml ? { html: body, text: null } : { html: null, text: body.trim() || null };
}

/** As many bytes as fit in one call to fromCharCode. */
const CHUNK = 32768;

/** RTF is plain bytes: one letter each, so the reader can tell them apart. */
const oneLetterPerByte = (bytes: Uint8Array) =>
  Array.from({ length: Math.ceil(bytes.length / CHUNK) }, (_, i) => String.fromCharCode(...bytes.subarray(i * CHUNK, (i + 1) * CHUNK))).join("");

/** The body from the compressed RTF of a .msg or a winmail.dat. Null when it cannot be opened. */
export function rtfFromCompressed(compressed: Uint8Array | undefined): RtfBody | null {
  if (!compressed) return null;
  try {
    return readRtf(oneLetterPerByte(Uint8Array.from(decompressRTF(compressed as unknown as number[]))));
  } catch {
    return null;
  }
}
