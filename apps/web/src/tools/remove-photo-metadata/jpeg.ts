/**
 * A JPEG without its notes, copied piece by piece: the picture is never decoded,
 * so it does not lose quality. What follows the end of the picture goes too. That
 * is where phones hide the clip of a motion photo and a second copy of the shot.
 */
import { ascii, asciiBytes, joinBytes, viewOf } from "@/lib/bytes";
import { orientationIn, orientationOnly, UPRIGHT } from "./orientation";

const EXIF = "Exif\0\0";
const ICC = "ICC_PROFILE\0";
const START_OF_SCAN = 0xda;
const END = 0xd9;
const APP0 = 0xe0;
const APP1 = 0xe1;
const APP2 = 0xe2;
const APP14 = 0xee;
const APP15 = 0xef;
const COMMENT = 0xfe;

/** A JFIF header without its thumbnail, which may still show what was cropped out of the photo. */
function jfifSegment(body: Uint8Array): Uint8Array {
  const segment = joinBytes([Uint8Array.of(0xff, APP0, 0, 16), body.subarray(0, 14)]);
  segment.fill(0, 16);
  return segment;
}

/** JFIF, the color profile and Adobe's color note change how the picture looks. */
function isNeeded(marker: number, body: Uint8Array): boolean {
  if (marker === COMMENT) return false;
  if (marker < APP0 || marker > APP15) return true;
  if (marker === APP2) return ascii(body, 0, ICC.length) === ICC;
  return marker === APP14 || (marker === APP0 && ascii(body, 0, 4) === "JFIF");
}

/** Where the packed picture data that starts at `from` gives way to the next marker. */
function endOfScan(bytes: Uint8Array, from: number): number {
  for (let i = from; i + 1 < bytes.length; i++) {
    if (bytes[i] !== 0xff) continue;
    const next = bytes[i + 1];
    const isData = next === 0 || next === 0xff || (next >= 0xd0 && next <= 0xd7);
    if (!isData) return i;
  }
  return bytes.length;
}

function exifSegment(orientation: number): Uint8Array {
  const body = joinBytes([asciiBytes(EXIF), orientationOnly(orientation)]);
  const size = body.length + 2;
  return joinBytes([Uint8Array.of(0xff, APP1, size >> 8, size & 0xff), body]);
}

export function cleanJpeg(bytes: Uint8Array): Uint8Array {
  const view = viewOf(bytes);
  const kept: Uint8Array[] = [];
  let orientation: number | null = null;
  let hasPicture = false;
  let at = 2;
  while (at + 4 <= bytes.length) {
    if (bytes[at] !== 0xff) throw new Error("Broken JPEG");
    const marker = bytes[at + 1];
    // Any number of 0xff may pad the space before a marker.
    if (marker === 0xff) { at++; continue; }
    if (marker === END) break;
    const end = at + 2 + view.getUint16(at + 2);
    if (end > bytes.length) throw new Error("Broken JPEG");
    const body = bytes.subarray(at + 4, end);
    // The first EXIF block is the one every program goes by.
    if (marker === APP1 && ascii(body, 0, EXIF.length) === EXIF) orientation ??= orientationIn(body.subarray(EXIF.length));
    if (isNeeded(marker, body)) kept.push(marker === APP0 ? jfifSegment(body) : bytes.subarray(at, end));
    at = end;
    if (marker !== START_OF_SCAN) continue;
    hasPicture = true;
    const scanEnd = endOfScan(bytes, at);
    kept.push(bytes.subarray(at, scanEnd));
    at = scanEnd;
  }
  if (!hasPicture) throw new Error("Broken JPEG");
  const turn = orientation === null || orientation === UPRIGHT ? [] : [exifSegment(orientation)];
  // JFIF asks to be first, so the note about turning goes after it.
  const first = kept[0]?.[1] === APP0 ? 1 : 0;
  return joinBytes([bytes.subarray(0, 2), ...kept.slice(0, first), ...turn, ...kept.slice(first), Uint8Array.of(0xff, END)]);
}
