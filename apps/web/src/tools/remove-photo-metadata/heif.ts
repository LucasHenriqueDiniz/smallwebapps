/**
 * HEIC, what an iPhone saves, and AVIF. Both are boxes that point at each other by
 * position in the file, so nothing can be taken out without moving the rest. The
 * notes are written over instead: same size, nothing left to read.
 */
import { ascii, joinBytes, viewOf } from "@/lib/bytes";

type Box = { type: string; start: number; end: number };
type Extent = { start: number; end: number };

/** A TIFF block with no entries, after the four bytes that say where it begins. */
const EMPTY_EXIF = [0, 0, 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 0, 0, 0, 0, 0];
const SPACE = 0x20;

/** The boxes side by side between two positions. `start` is where the content begins. */
function boxesIn(bytes: Uint8Array, from: number, to: number): Box[] {
  const view = viewOf(bytes);
  const boxes: Box[] = [];
  for (let at = from; at + 8 <= to; ) {
    const short = view.getUint32(at);
    const size = short === 1 ? Number(view.getBigUint64(at + 8)) : short === 0 ? to - at : short;
    if (size < 8 || at + size > to) break;
    boxes.push({ type: ascii(bytes, at + 4, 4), start: at + (short === 1 ? 16 : 8), end: at + size });
    at += size;
  }
  return boxes;
}

/** Which items of the file are notes, by number: EXIF, and XMP saved as a document. */
function noteItems(bytes: Uint8Array, iinf: Box): Map<number, "exif" | "text"> {
  const view = viewOf(bytes);
  const items = new Map<number, "exif" | "text">();
  const isLong = bytes[iinf.start] > 0;
  for (const { type, start } of boxesIn(bytes, iinf.start + (isLong ? 8 : 6), iinf.end)) {
    const version = bytes[start];
    if (type !== "infe" || version < 2) continue;
    const id = version === 2 ? view.getUint16(start + 4) : view.getUint32(start + 4);
    const kind = ascii(bytes, start + (version === 2 ? 8 : 10), 4);
    if (kind === "Exif") items.set(id, "exif");
    if (kind === "mime" || kind === "uri ") items.set(id, "text");
  }
  return items;
}

/** Where each item lies. An item may be in several pieces, or inside the `idat` box. */
function itemPlaces(bytes: Uint8Array, iloc: Box, idat: Box | undefined): Map<number, Extent[]> {
  const view = viewOf(bytes);
  let at = iloc.start + 4;
  const read = (size: number) => {
    const value = size === 0 ? 0 : size === 2 ? view.getUint16(at) : size === 4 ? view.getUint32(at) : Number(view.getBigUint64(at));
    at += size;
    return value;
  };
  const version = bytes[iloc.start];
  const sizes = read(2);
  const [offsetSize, lengthSize, baseSize] = [sizes >> 12, (sizes >> 8) & 15, (sizes >> 4) & 15];
  const indexSize = version === 0 ? 0 : sizes & 15;
  const places = new Map<number, Extent[]>();
  for (let left = read(version < 2 ? 2 : 4); left > 0; left--) {
    const id = read(version < 2 ? 2 : 4);
    const isInIdat = version > 0 && (read(2) & 15) === 1;
    read(2);
    const base = read(baseSize) + (isInIdat && idat ? idat.start : 0);
    const extents: Extent[] = [];
    for (let pieces = read(2); pieces > 0; pieces--) {
      read(indexSize);
      const start = base + read(offsetSize);
      extents.push({ start, end: start + read(lengthSize) });
    }
    places.set(id, extents);
  }
  return places;
}

type Note = { kind: "exif" | "text"; pieces: Extent[] };

function notesOf(bytes: Uint8Array): Note[] {
  const meta = boxesIn(bytes, 0, bytes.length).find(({ type }) => type === "meta");
  if (!meta) throw new Error("Broken HEIF");
  const inner = boxesIn(bytes, meta.start + 4, meta.end);
  const box = (name: string) => inner.find(({ type }) => type === name);
  const [iinf, iloc] = [box("iinf"), box("iloc")];
  if (!iinf || !iloc) throw new Error("Broken HEIF");
  const places = itemPlaces(bytes, iloc, box("idat"));
  return [...noteItems(bytes, iinf)].map(([id, kind]) => ({ kind, pieces: places.get(id) ?? [] }));
}

/** The TIFF block of the EXIF note, or null when there is none. */
export function heifExif(bytes: Uint8Array): Uint8Array | null {
  const note = notesOf(bytes).find(({ kind }) => kind === "exif");
  const content = joinBytes((note?.pieces ?? []).map(({ start, end }) => bytes.subarray(start, end)));
  if (content.length < EMPTY_EXIF.length) return null;
  return content.subarray(4 + viewOf(content).getUint32(0));
}

export function cleanHeif(bytes: Uint8Array): Uint8Array {
  const cleaned = bytes.slice();
  // A box with a private name: editing history and signatures of where the picture came from.
  for (const { type, start, end } of boxesIn(bytes, 0, bytes.length)) if (type === "uuid") cleaned.fill(0, start + 16, end);
  for (const { kind, pieces } of notesOf(bytes)) {
    pieces.forEach(({ start, end }, piece) => {
      cleaned.fill(kind === "text" ? SPACE : 0, start, end);
      if (kind === "exif" && piece === 0 && end - start >= EMPTY_EXIF.length) cleaned.set(EMPTY_EXIF, start);
    });
  }
  return cleaned;
}
