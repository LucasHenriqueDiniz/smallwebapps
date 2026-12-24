/**
 * HEIC, what an iPhone saves, and AVIF. Both are boxes that point at each other by
 * position in the file, so nothing can be taken out without moving the rest. The
 * notes are written over instead: same size, nothing left to read.
 */
import { ascii, asciiBytes, joinBytes, viewOf } from "@/lib/bytes";

type Box = { type: string; at: number; start: number; end: number };
type Extent = { start: number; end: number };

/** A TIFF block with no entries, after the four bytes that say where it begins. */
const EMPTY_EXIF = [0, 0, 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 0, 0, 0, 0, 0];
const SPACE = 0x20;
/** What draws the picture. Phones add boxes of their own beside these: a clip with sound, the place, a serial number. */
const NEEDED = new Set(["ftyp", "meta", "mdat", "moov"]);
const NOTES_IN_A_SEQUENCE = new Set(["udta", "meta", "uuid"]);

/** The boxes side by side between two positions. `at` is where the box begins and `start` its content. */
function boxesIn(bytes: Uint8Array, from: number, to: number): Box[] {
  const view = viewOf(bytes);
  const boxes: Box[] = [];
  for (let at = from; at + 8 <= to; ) {
    const short = view.getUint32(at);
    const size = short === 1 ? Number(view.getBigUint64(at + 8)) : short === 0 ? to - at : short;
    if (size < 8 || at + size > to) break;
    boxes.push({ type: ascii(bytes, at + 4, 4), at, start: at + (short === 1 ? 16 : 8), end: at + size });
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
type Contents = { notes: Note[]; items: Extent[] };

function contentsOf(bytes: Uint8Array): Contents {
  const meta = boxesIn(bytes, 0, bytes.length).find(({ type }) => type === "meta");
  if (!meta) throw new Error("Broken HEIF");
  const inner = boxesIn(bytes, meta.start + 4, meta.end);
  const box = (name: string) => inner.find(({ type }) => type === name);
  const [iinf, iloc] = [box("iinf"), box("iloc")];
  if (!iinf || !iloc) throw new Error("Broken HEIF");
  const places = itemPlaces(bytes, iloc, box("idat"));
  const notes = [...noteItems(bytes, iinf)].map(([id, kind]) => ({ kind, pieces: places.get(id) ?? [] }));
  return { notes, items: [...places.values()].flat() };
}

/** The TIFF block of the EXIF note, or null when there is none. */
export function heifExif(bytes: Uint8Array): Uint8Array | null {
  const note = contentsOf(bytes).notes.find(({ kind }) => kind === "exif");
  const content = joinBytes((note?.pieces ?? []).map(({ start, end }) => bytes.subarray(start, end)));
  if (content.length < EMPTY_EXIF.length) return null;
  return content.subarray(4 + viewOf(content).getUint32(0));
}

/** Empties a box and names it "free", which is how the format spells unused space. */
function empty(bytes: Uint8Array, { at, start, end }: Box) {
  bytes.fill(0, start, end);
  bytes.set(asciiBytes("free"), at + 4);
}

/** Whatever no item points at: pieces of an older version, or something hidden between two pictures. */
function emptyGaps(bytes: Uint8Array, box: Extent, items: readonly Extent[]) {
  let at = box.start;
  for (const { start, end } of [...items].sort((a, b) => a.start - b.start)) {
    if (start > at) bytes.fill(0, at, Math.min(start, box.end));
    at = Math.max(at, end);
  }
  if (at < box.end) bytes.fill(0, at, box.end);
}

export function cleanHeif(bytes: Uint8Array): Uint8Array {
  const cleaned = bytes.slice();
  const boxes = boxesIn(bytes, 0, bytes.length);
  const { notes, items } = contentsOf(bytes);
  const film = boxes.find(({ type }) => type === "moov");
  for (const box of boxes) {
    if (!NEEDED.has(box.type)) empty(cleaned, box);
    // A burst or an animation points into this box from elsewhere, so its gaps are not gaps.
    if (box.type === "mdat" && !film) emptyGaps(cleaned, box, items);
  }
  if (film) boxesIn(bytes, film.start, film.end).filter(({ type }) => NOTES_IN_A_SEQUENCE.has(type)).forEach((box) => empty(cleaned, box));
  cleaned.fill(0, boxes.at(-1)!.end);
  for (const { kind, pieces } of notes) {
    pieces.forEach(({ start, end }, piece) => {
      cleaned.fill(kind === "text" ? SPACE : 0, start, end);
      if (kind === "exif" && piece === 0 && end - start >= EMPTY_EXIF.length) cleaned.set(EMPTY_EXIF, start);
    });
  }
  return cleaned;
}
