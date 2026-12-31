/**
 * HEIF, the container of HEIC and AVIF: boxes inside boxes, and items found by
 * their position in the file. Enough of it to say what a file is, where its EXIF
 * lies, in which colours it was taken and how many pictures it holds.
 */
import { ascii, joinBytes, viewOf } from "@/lib/bytes";

export type Box = { type: string; at: number; start: number; end: number };
export type Extent = { start: number; end: number };
export type Item = { type: string; isHidden: boolean };

const HEVC_BRANDS = /^(hei[cxms]|hev[cxms])$/;
const STILL_BRANDS = /^(mif1|msf1)$/;
const AVIF_BRANDS = /^avi[fs]$/;

/** The boxes side by side between two positions. `at` is where the box begins and `start` its content. */
export function boxesIn(bytes: Uint8Array, from: number, to: number): Box[] {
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

/** Which of the two a file is, by the names it gives itself in its first box. Null for anything else. */
export function heifKind(bytes: Uint8Array): "heic" | "avif" | null {
  if (bytes.length < 12 || ascii(bytes, 4, 4) !== "ftyp") return null;
  const end = Math.min(bytes.length, viewOf(bytes).getUint32(0));
  const brands = [ascii(bytes, 8, 4)];
  for (let at = 16; at + 4 <= end; at += 4) brands.push(ascii(bytes, at, 4));
  if (AVIF_BRANDS.test(brands[0])) return "avif";
  if (brands.some((brand) => HEVC_BRANDS.test(brand))) return "heic";
  if (!brands.some((brand) => STILL_BRANDS.test(brand))) return null;
  return brands.some((brand) => AVIF_BRANDS.test(brand)) ? "avif" : "heic";
}

/** The boxes inside `meta`, which list the items of the file. */
export function metaBoxes(bytes: Uint8Array): Box[] {
  const meta = boxesIn(bytes, 0, bytes.length).find(({ type }) => type === "meta");
  if (!meta) throw new Error("Broken HEIF");
  return boxesIn(bytes, meta.start + 4, meta.end);
}

/** Every item of the file, by number. */
export function itemsIn(bytes: Uint8Array, iinf: Box): Map<number, Item> {
  const view = viewOf(bytes);
  const items = new Map<number, Item>();
  const isLong = bytes[iinf.start] > 0;
  for (const { type, start } of boxesIn(bytes, iinf.start + (isLong ? 8 : 6), iinf.end)) {
    const version = bytes[start];
    if (type !== "infe" || version < 2) continue;
    const id = version === 2 ? view.getUint16(start + 4) : view.getUint32(start + 4);
    const kind = ascii(bytes, start + (version === 2 ? 8 : 10), 4);
    items.set(id, { type: kind, isHidden: (bytes[start + 3] & 1) === 1 });
  }
  return items;
}

/** Where each item lies. An item may be in several pieces, or inside the `idat` box. */
export function itemPlaces(bytes: Uint8Array, iloc: Box, idat: Box | undefined): Map<number, Extent[]> {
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

/** The first four bytes of the note say where its TIFF block begins. */
const SHORTEST_EXIF = 18;

/** The TIFF block of the EXIF note, or null when there is none. */
export function heifExif(bytes: Uint8Array): Uint8Array | null {
  const inner = metaBoxes(bytes);
  const box = (name: string) => inner.find(({ type }) => type === name);
  const [iinf, iloc] = [box("iinf"), box("iloc")];
  if (!iinf || !iloc) throw new Error("Broken HEIF");
  const note = [...itemsIn(bytes, iinf)].find(([, { type }]) => type === "Exif");
  const pieces = note ? (itemPlaces(bytes, iloc, box("idat")).get(note[0]) ?? []) : [];
  const content = joinBytes(pieces.map(({ start, end }) => bytes.subarray(start, end)));
  if (content.length < SHORTEST_EXIF) return null;
  return content.subarray(4 + viewOf(content).getUint32(0));
}
