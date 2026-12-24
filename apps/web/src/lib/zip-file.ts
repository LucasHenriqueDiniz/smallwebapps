/**
 * Reads the files inside a zip without opening the whole zip. The list is at its
 * end, and each file is cut out of the blob when it is asked for, so a chat export
 * with two gigabytes of video costs the memory of the photo on the screen.
 */
import { viewOf } from "./bytes";

export type ZipEntry = {
  /** The whole path inside the zip. */
  path: string;
  size: number;
  read: () => Promise<Blob>;
};

const [END, END_64, FINDER_64, LISTED, LOCAL] = [0x06054b50, 0x06064b50, 0x07064b50, 0x02014b50, 0x04034b50];
const [END_SIZE, FINDER_SIZE, LOCAL_SIZE, LISTED_SIZE] = [22, 20, 30, 46];
/** A comment can follow the list, up to this long. */
const LONGEST_COMMENT = 65_535;
/** This in a 32-bit field means the number did not fit and is somewhere else. */
const ELSEWHERE = 0xffffffff;
const [STORED, DEFLATED] = [0, 8];
const LOCKED_FLAG = 1;

export class ZipError extends Error {}

export const nameOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);

const bytesOf = async (blob: Blob, start: number, end: number) => new Uint8Array(await blob.slice(start, end).arrayBuffer());

/** Rejects with a ZipError when the file is no zip, or is cut short. */
export async function openZip(zip: Blob): Promise<ZipEntry[]> {
  const { start, length } = await findList(zip);
  const list = await bytesOf(zip, start, start + length);
  const view = viewOf(list);
  const entries: ZipEntry[] = [];
  for (let at = 0; at + LISTED_SIZE <= list.length && view.getUint32(at, true) === LISTED; ) {
    const [nameLength, extraLength, commentLength] = [28, 30, 32].map((field) => view.getUint16(at + field, true));
    const nameEnd = at + LISTED_SIZE + nameLength;
    const path = decodeName(list.subarray(at + LISTED_SIZE, nameEnd));
    const [size, packed, offset] = sizes(view, at, nameEnd, extraLength);
    const [flags, method] = [view.getUint16(at + 8, true), view.getUint16(at + 10, true)];
    if (!path.endsWith("/")) entries.push({ path, size, read: () => extract(zip, { path, packed, offset, method, isLocked: (flags & LOCKED_FLAG) !== 0 }) });
    at = nameEnd + extraLength + commentLength;
  }
  if (entries.length === 0) throw new ZipError("empty");
  return entries;
}

async function findList(zip: Blob): Promise<{ start: number; length: number }> {
  const tailStart = Math.max(0, zip.size - END_SIZE - LONGEST_COMMENT);
  const tail = await bytesOf(zip, tailStart, zip.size);
  const view = viewOf(tail);
  let end = tail.length - END_SIZE;
  while (end >= 0 && view.getUint32(end, true) !== END) end--;
  if (end < 0) throw new ZipError("not a zip, or cut short");
  const [length, start] = [view.getUint32(end + 12, true), view.getUint32(end + 16, true)];
  if (length !== ELSEWHERE && start !== ELSEWHERE) return { start, length };

  const finder = end - FINDER_SIZE;
  if (finder < 0 || view.getUint32(finder, true) !== FINDER_64) throw new ZipError("cut short");
  const at = Number(view.getBigUint64(finder + 8, true));
  const large = viewOf(await bytesOf(zip, at, at + 56));
  if (large.byteLength < 56 || large.getUint32(0, true) !== END_64) throw new ZipError("cut short");
  return { length: Number(large.getBigUint64(40, true)), start: Number(large.getBigUint64(48, true)) };
}

/** Size, packed size and place. Past four gigabytes they move to the extra field, in this order. */
function sizes(view: DataView, at: number, extraStart: number, extraLength: number): number[] {
  const values = [24, 20, 42].map((field) => view.getUint32(at + field, true));
  if (!values.includes(ELSEWHERE)) return values;
  for (let extra = extraStart; extra + 4 <= extraStart + extraLength; extra += 4 + view.getUint16(extra + 2, true)) {
    if (view.getUint16(extra, true) !== 1) continue;
    let next = extra + 4;
    return values.map((value) => {
      if (value !== ELSEWHERE) return value;
      next += 8;
      return Number(view.getBigUint64(next - 8, true));
    });
  }
  throw new ZipError("cut short");
}

/** Most programs write names in UTF-8, some without saying so. The old alphabet is what is left. */
function decodeName(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

type Packed = { path: string; packed: number; offset: number; method: number; isLocked: boolean };

async function extract(zip: Blob, { path, packed, offset, method, isLocked }: Packed): Promise<Blob> {
  if (isLocked) throw new ZipError(`${path} has a password`);
  const local = viewOf(await bytesOf(zip, offset, offset + LOCAL_SIZE));
  if (local.byteLength < LOCAL_SIZE || local.getUint32(0, true) !== LOCAL) throw new ZipError(`${path} is cut short`);
  // Its own name and extra field, which can be longer than the ones in the list.
  const start = offset + LOCAL_SIZE + local.getUint16(26, true) + local.getUint16(28, true);
  const data = zip.slice(start, start + packed);
  if (data.size < packed) throw new ZipError(`${path} is cut short`);
  if (method === STORED) return data;
  if (method !== DEFLATED) throw new ZipError(`${path} is packed in a way browsers cannot open`);
  return new Response(data.stream().pipeThrough(new DecompressionStream("deflate-raw"))).blob();
}
