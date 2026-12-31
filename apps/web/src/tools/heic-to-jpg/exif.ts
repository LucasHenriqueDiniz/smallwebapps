/** Carrying the EXIF block of a HEIC over to the JPG made from it. */
import { asciiBytes, joinBytes } from "@/lib/bytes";

const ORIENTATION_TAG = 0x0112;
const UPRIGHT = 1;
const ENTRY_SIZE = 12;
const HEADER = asciiBytes("Exif\0\0");
/** A JPEG segment counts its own length in two bytes. */
const LONGEST_SEGMENT = 0xffff;

/**
 * The block with "turn it" switched off, because the pixels are already turned,
 * and without the small copy it may point at, which may still lie on its side.
 */
export function uprightTiff(tiff: Uint8Array): Uint8Array {
  const copy = tiff.slice();
  if (copy.length < 8) return copy;
  const view = new DataView(copy.buffer);
  const isLittle = view.getUint16(0) === 0x4949;
  const first = view.getUint32(4, isLittle);
  if (first + 2 > copy.length) return copy;
  const end = first + 2 + view.getUint16(first, isLittle) * ENTRY_SIZE;
  for (let entry = first + 2; entry < end && entry + ENTRY_SIZE <= copy.length; entry += ENTRY_SIZE) {
    if (view.getUint16(entry, isLittle) === ORIENTATION_TAG) view.setUint16(entry + 8, UPRIGHT, isLittle);
  }
  if (end + 4 <= copy.length) view.setUint32(end, 0);
  return copy;
}

export const fitsInJpeg = (tiff: Uint8Array) => tiff.length + HEADER.length + 2 <= LONGEST_SEGMENT;

/** The JPG with the block in it, right after the first two bytes. The picture is not copied in memory. */
export function withExif(jpg: Blob, tiff: Uint8Array): Blob {
  const size = tiff.length + HEADER.length + 2;
  const segment = joinBytes([Uint8Array.of(0xff, 0xe1, size >> 8, size & 0xff), HEADER, tiff]);
  return new Blob([jpg.slice(0, 2), segment as BlobPart, jpg.slice(2)], { type: "image/jpeg" });
}
