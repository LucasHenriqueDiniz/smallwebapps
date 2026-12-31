/** What can be told of a dropped file without drawing it: what it is, its colours and how many pictures it holds. */
import { ascii, asciiBytes } from "@/lib/bytes";
import { boxesIn, heifKind, itemPlaces, itemsIn, metaBoxes, type Box } from "@/lib/heif";

export const UNREADABLE = "This could not be read. If it is a folder, open it and choose the photos inside.";
const AVIF = "This is an AVIF, not a HEIC. This tool reads HEIC, what an iPhone saves.";
const PNG = "This is a PNG, not a HEIC. It already opens on any computer.";
const OTHER = "This is not a HEIC photo. Choose the .heic or .heif files your iPhone made.";
export const BROKEN = "This file is damaged, or is a kind of HEIC that cannot be read.";

export type Inspected = { kind: "heic" | "jpeg" } | { kind: "refused"; problem: string };

/** Whether the file ends before its pictures do. Safari draws such a file anyway, half of it blank. */
function isCutShort(bytes: Uint8Array): boolean {
  try {
    const inner = metaBoxes(bytes);
    const box = (name: string) => inner.find(({ type }) => type === name);
    const iloc = box("iloc");
    return !iloc || [...itemPlaces(bytes, iloc, box("idat")).values()].flat().some(({ end }) => end > bytes.length);
  } catch {
    return true;
  }
}

/** Goes by the first bytes, so a wrong ending does not matter. */
export function inspect(bytes: Uint8Array): Inspected {
  if (bytes.length === 0) return { kind: "refused", problem: UNREADABLE };
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return { kind: "jpeg" };
  const kind = heifKind(bytes);
  if (kind === "heic") return isCutShort(bytes) ? { kind: "refused", problem: BROKEN } : { kind };
  const problem = kind === "avif" ? AVIF : ascii(bytes, 1, 3) === "PNG" ? PNG : OTHER;
  return { kind: "refused", problem };
}

const child = (bytes: Uint8Array, box: Box | undefined, type: string) =>
  box && boxesIn(bytes, box.start, box.end).find((inner) => inner.type === type);

const P3_PRIMARIES = 12;
const NAME = "Display P3";
/** An ICC profile writes its name in plain letters or in two bytes each, depending on its age. */
const NAMES = [asciiBytes(NAME), Uint8Array.from([...NAME].flatMap((letter) => [0, letter.charCodeAt(0)]))];

const holds = (bytes: Uint8Array, part: Uint8Array) =>
  bytes.some((_, at) => bytes[at] === part[0] && part.every((byte, i) => bytes[at + i] === byte));

function saysP3(bytes: Uint8Array, { start, end }: Box): boolean {
  const type = ascii(bytes, start, 4);
  if (type === "nclx") return ((bytes[start + 4] << 8) | bytes[start + 5]) === P3_PRIMARIES;
  return NAMES.some((name) => holds(bytes.subarray(start + 4, end), name));
}

/** Whether the numbers of the picture are Display P3, as an iPhone writes them, and not sRGB. */
export function isDisplayP3(bytes: Uint8Array): boolean {
  const properties = child(bytes, metaBoxes(bytes).find(({ type }) => type === "iprp"), "ipco");
  if (!properties) return false;
  return boxesIn(bytes, properties.start, properties.end).some((box) => box.type === "colr" && saysP3(bytes, box));
}

const PICTURES = new Set(["hvc1", "grid", "iden", "iovl", "av01", "avc1", "jpeg", "unci"]);
/** Items drawn from: the tiles of a grid, and the layers of an overlay. */
const BUILT_FROM_PARTS = new Set(["grid", "iden", "iovl"]);
/** A small copy, or a depth or brightness map, of another picture. */
const HELPERS = new Set(["thmb", "auxl"]);

/** The items that only serve another one, as the `iref` box says. */
function partsIn(bytes: Uint8Array, iref: Box, typeOf: (id: number) => string): Set<number> {
  const size = bytes[iref.start] === 0 ? 2 : 4;
  const idAt = (at: number) => Array.from({ length: size }, (_, i) => bytes[at + i]).reduce((id, byte) => id * 256 + byte, 0);
  const parts = new Set<number>();
  for (const { type, start } of boxesIn(bytes, iref.start + 4, iref.end)) {
    const from = idAt(start);
    if (HELPERS.has(type)) parts.add(from);
    if (type !== "dimg" || !BUILT_FROM_PARTS.has(typeOf(from))) continue;
    const count = (bytes[start + size] << 8) | bytes[start + size + 1];
    for (let i = 0; i < count; i++) parts.add(idAt(start + size + 2 + i * size));
  }
  return parts;
}

/** How many pictures the file holds besides the main one: the rest of a burst. */
export function otherPictures(bytes: Uint8Array): number {
  const inner = metaBoxes(bytes);
  const iinf = inner.find(({ type }) => type === "iinf");
  if (!iinf) return 0;
  const items = itemsIn(bytes, iinf);
  const iref = inner.find(({ type }) => type === "iref");
  const parts = iref ? partsIn(bytes, iref, (id) => items.get(id)?.type ?? "") : new Set<number>();
  const pictures = [...items].filter(([id, { type, isHidden }]) => PICTURES.has(type) && !isHidden && !parts.has(id));
  return Math.max(0, pictures.length - 1);
}
