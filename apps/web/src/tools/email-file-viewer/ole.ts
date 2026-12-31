/**
 * Whether a compound file (MS-CFB, the box a .msg is) is what it says it is. The
 * library that reads it believes its counts and follows its directory as given, so
 * a made-up one is turned down here.
 */
import { viewOf } from "@/lib/bytes";

const HEADER_BYTES = 512;
const ENTRY_BYTES = 128;
const IN_HEADER = 109;
const [STORAGE, STREAM, ROOT] = [1, 2, 5];
/** Sector numbers from here up are marks, not places. */
const LAST_SECTOR = 0xfffffffa;
const NONE = 0xffffffff;

type Box = { view: DataView; size: number; sectors: number };

const offsetOf = ({ size }: Box, sector: number) => (sector + 1) * size;
const isThere = (box: Box, sector: number) => sector < LAST_SECTOR && offsetOf(box, sector) + box.size <= box.view.byteLength;

/** The sectors that hold the table of which sector follows which. */
function tableSectors(box: Box, count: number, difatStart: number, difatCount: number): number[] {
  const { view, size } = box;
  const sectors = Array.from({ length: Math.min(count, IN_HEADER) }, (_, i) => view.getUint32(76 + i * 4, true));
  let next = difatStart;
  for (let n = 0; n < difatCount && sectors.length < count && isThere(box, next); n++) {
    for (let i = 0; i < size / 4 - 1 && sectors.length < count; i++) sectors.push(view.getUint32(offsetOf(box, next) + i * 4, true));
    next = view.getUint32(offsetOf(box, next) + size - 4, true);
  }
  return sectors;
}

/** Every entry is reached once at most, and no stream is longer than the whole file. */
function isSoundDirectory(box: Box, start: number, table: number[]): boolean {
  const { view, size } = box;
  const after = (sector: number) => {
    const holder = table[Math.floor(sector / (size / 4))];
    return holder !== undefined && isThere(box, holder) ? view.getUint32(offsetOf(box, holder) + (sector % (size / 4)) * 4, true) : NONE;
  };
  const seen = new Set<number>();
  const linked = new Set<number>([0]);
  for (let sector = start; isThere(box, sector); sector = after(sector)) {
    if (seen.has(sector)) return false;
    seen.add(sector);
    for (let at = offsetOf(box, sector); at < offsetOf(box, sector) + size; at += ENTRY_BYTES) {
      const type = view.getUint8(at + 66);
      if (type !== STORAGE && type !== STREAM && type !== ROOT) continue;
      if (type !== STORAGE && view.getUint32(at + 120, true) > view.byteLength) return false;
      for (const link of [68, 72, 76].map((field) => view.getUint32(at + field, true))) {
        if (link === NONE) continue;
        if (linked.has(link)) return false;
        linked.add(link);
      }
    }
  }
  return true;
}

export function isSoundContainer(bytes: Uint8Array): boolean {
  if (bytes.length < HEADER_BYTES) return false;
  const view = viewOf(bytes);
  const shift = view.getUint16(30, true);
  if (shift !== 9 && shift !== 12) return false;
  const size = 1 << shift;
  const box: Box = { view, size, sectors: Math.ceil(bytes.length / size) };
  const [tableCount, miniCount, difatCount] = [44, 64, 72].map((at) => view.getUint32(at, true));
  if (Math.max(tableCount, miniCount, difatCount) > box.sectors) return false;
  const table = tableSectors(box, tableCount, view.getUint32(68, true), difatCount);
  return isSoundDirectory(box, view.getUint32(48, true), table);
}
