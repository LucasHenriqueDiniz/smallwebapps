/** PNG and WebP both keep everything in named chunks, so cleaning one is a matter of which to copy. */
import { ascii, asciiBytes, joinBytes, viewOf } from "@/lib/bytes";
import { webpExif } from "@/lib/webp-exif";
import { orientationIn, orientationOnly, UPRIGHT } from "./orientation";

const PNG_SIGNATURE_SIZE = 8;
/** Length, name and checksum around the content of a PNG chunk. */
const PNG_CHUNK_EXTRA = 12;
/** What draws the picture: pixels, colors, size on paper and animation. Notes are everything else. */
const PNG_NEEDED = new Set([
  "IHDR", "PLTE", "IDAT", "IEND", "tRNS", "cHRM", "gAMA", "iCCP", "sBIT", "sRGB", "cICP", "mDCV", "cLLI",
  "bKGD", "hIST", "pHYs", "sPLT", "acTL", "fcTL", "fdAT",
]);

function crc32(bytes: Uint8Array): number {
  let crc = ~0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return ~crc >>> 0;
}

function pngChunk(name: string, body: Uint8Array): Uint8Array {
  const named = joinBytes([asciiBytes(name), body]);
  const numbers = new DataView(new ArrayBuffer(8));
  numbers.setUint32(0, body.length);
  numbers.setUint32(4, crc32(named));
  const [size, checksum] = [new Uint8Array(numbers.buffer, 0, 4), new Uint8Array(numbers.buffer, 4, 4)];
  return joinBytes([size, named, checksum]);
}

export function cleanPng(bytes: Uint8Array): Uint8Array {
  const view = viewOf(bytes);
  const kept = [bytes.subarray(0, PNG_SIGNATURE_SIZE)];
  let at = PNG_SIGNATURE_SIZE;
  while (at + PNG_CHUNK_EXTRA <= bytes.length) {
    const end = at + PNG_CHUNK_EXTRA + view.getUint32(at);
    const name = ascii(bytes, at + 4, 4);
    if (end > bytes.length) throw new Error("Broken PNG");
    if (PNG_NEEDED.has(name)) kept.push(bytes.subarray(at, end));
    if (name === "eXIf") {
      const orientation = orientationIn(bytes.subarray(at + 8, end - 4));
      if (orientation !== UPRIGHT) kept.push(pngChunk("eXIf", orientationOnly(orientation)));
    }
    at = end;
    if (name === "IEND") return joinBytes(kept);
  }
  throw new Error("Broken PNG");
}

const RIFF_HEADER_SIZE = 12;
const CHUNK_HEADER_SIZE = 8;
const WEBP_NEEDED = new Set(["VP8 ", "VP8L", "VP8X", "ALPH", "ANIM", "ANMF", "ICCP"]);
/** Where the VP8X chunk says which notes the file has. */
const HAS_EXIF = 0x08;
const HAS_XMP = 0x04;

function riffChunk(name: string, body: Uint8Array): Uint8Array {
  const header = new Uint8Array(CHUNK_HEADER_SIZE);
  header.set(asciiBytes(name));
  viewOf(header).setUint32(4, body.length, true);
  return joinBytes([header, body, new Uint8Array(body.length % 2)]);
}

export function cleanWebp(bytes: Uint8Array): Uint8Array {
  const view = viewOf(bytes);
  const exif = webpExif(bytes);
  const orientation = exif ? orientationIn(exif) : UPRIGHT;
  const kept: Uint8Array[] = [];
  let at = RIFF_HEADER_SIZE;
  while (at + CHUNK_HEADER_SIZE <= bytes.length) {
    const size = view.getUint32(at + 4, true);
    // Only the filler byte at the very end may be missing.
    if (at + CHUNK_HEADER_SIZE + size > bytes.length) throw new Error("Broken WebP");
    const end = at + CHUNK_HEADER_SIZE + size + (size % 2);
    const name = ascii(bytes, at, 4);
    if (WEBP_NEEDED.has(name)) {
      const chunk = bytes.slice(at, end);
      if (name === "VP8X") chunk[CHUNK_HEADER_SIZE] = (chunk[CHUNK_HEADER_SIZE] & ~(HAS_EXIF | HAS_XMP)) | (orientation === UPRIGHT ? 0 : HAS_EXIF);
      kept.push(chunk);
    }
    at = end;
  }
  if (kept.length === 0) throw new Error("Broken WebP");
  if (orientation !== UPRIGHT) kept.push(riffChunk("EXIF", orientationOnly(orientation)));
  const content = joinBytes([asciiBytes("WEBP"), ...kept]);
  return riffChunk("RIFF", content);
}
