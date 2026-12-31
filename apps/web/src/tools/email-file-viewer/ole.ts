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
/** Streams shorter than this are cut in small sectors, inside the root's stream (MS-CFB). */
const SHORT_STREAM = 4096;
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

/** Which sector follows one, as the sectors named in `holders` have it written. */
function follower(box: Box, holders: number[]) {
  const each = box.size / 4;
  return (sector: number) => {
    const holder = holders[Math.floor(sector / each)];
    return holder !== undefined && isThere(box, holder) ? box.view.getUint32(offsetOf(box, holder) + (sector % each) * 4, true) : NONE;
  };
}

/** The sectors of a chain, from its first to its end. Null when one of them is taken already. */
function claim(first: number, after: (sector: number) => number, taken: Set<number>): number[] | null {
  const chain: number[] = [];
  for (let sector = first; sector < LAST_SECTOR; sector = after(sector)) {
    if (taken.has(sector)) return null;
    taken.add(sector);
    chain.push(sector);
  }
  return chain;
}

type Stream = { start: number; size: number; isRoot: boolean };

/** Every entry is reached once at most, and no stream is longer than the whole file. Null when not. */
function streamsOf(box: Box, start: number, after: (sector: number) => number): Stream[] | null {
  const { view, size } = box;
  const sectors = claim(start, after, new Set());
  if (!sectors) return null;
  const linked = new Set<number>([0]);
  const streams: Stream[] = [];
  for (const sector of sectors.filter((each) => isThere(box, each))) {
    for (let at = offsetOf(box, sector); at < offsetOf(box, sector) + size; at += ENTRY_BYTES) {
      const type = view.getUint8(at + 66);
      if (type !== STORAGE && type !== STREAM && type !== ROOT) continue;
      for (const link of [68, 72, 76].map((field) => view.getUint32(at + field, true))) {
        if (link === NONE) continue;
        if (linked.has(link)) return null;
        linked.add(link);
      }
      if (type === STORAGE) continue;
      const length = view.getUint32(at + 120, true);
      if (length > view.byteLength) return null;
      if (length > 0) streams.push({ start: view.getUint32(at + 116, true), size: length, isRoot: type === ROOT });
    }
  }
  return streams;
}

/**
 * No two streams share a sector, and together they are no longer than the file. The
 * library reads each one from the start, so shared bytes are read once for every
 * entry that names them: a small file can ask for gigabytes that way.
 */
function isApart(box: Box, streams: Stream[], after: (sector: number) => number, afterShort: (sector: number) => number): boolean {
  const taken = new Set<number>();
  const takenShort = new Set<number>();
  let total = 0;
  for (const { start, size, isRoot } of streams) {
    // The root's stream is the box the short ones live in, so it is not counted twice.
    if (!isRoot) total += size;
    const isShort = !isRoot && size < SHORT_STREAM;
    if (!claim(start, isShort ? afterShort : after, isShort ? takenShort : taken)) return false;
  }
  return total <= box.view.byteLength;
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
  const after = follower(box, tableSectors(box, tableCount, view.getUint32(68, true), difatCount));
  const streams = streamsOf(box, view.getUint32(48, true), after);
  if (!streams) return false;
  // The table of the short streams is itself a chain of ordinary sectors.
  const shortTable = claim(view.getUint32(60, true), after, new Set());
  return Boolean(shortTable) && isApart(box, streams, after, follower(box, shortTable!.slice(0, miniCount)));
}
