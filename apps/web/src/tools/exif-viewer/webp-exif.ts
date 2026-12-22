/**
 * WebP keeps EXIF in a chunk of its own, and exifr does not open the container
 * ("Unknown file format"). It does read the chunk's content, which is plain TIFF.
 * Format: https://developers.google.com/speed/webp/docs/riff_container
 */

const RIFF_HEADER_SIZE = 12;
const CHUNK_HEADER_SIZE = 8;
const TIFF_HEADER_SIZE = 8;
/** What a JPEG puts before its TIFF data. Some converters copy it into the WebP. */
const JPEG_EXIF_PREFIX = "Exif\0\0";

function ascii(bytes: Uint8Array, start: number, length: number): string {
  return String.fromCharCode(...bytes.subarray(start, start + length));
}

/** Goes by the content: a WebP saved with a .jpg name is still a WebP. */
export async function isWebp(file: Blob): Promise<boolean> {
  const header = new Uint8Array(await file.slice(0, RIFF_HEADER_SIZE).arrayBuffer());
  return ascii(header, 0, 4) === "RIFF" && ascii(header, 8, 4) === "WEBP";
}

/** The TIFF data in a WebP file's EXIF chunk, or null when it has none. */
export function webpExif(bytes: Uint8Array): Uint8Array | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = RIFF_HEADER_SIZE;
  while (offset + CHUNK_HEADER_SIZE <= bytes.length) {
    const size = view.getUint32(offset + 4, true);
    const start = offset + CHUNK_HEADER_SIZE;
    if (ascii(bytes, offset, 4) === "EXIF") {
      const chunk = bytes.subarray(start, start + size);
      const prefixed = ascii(chunk, 0, JPEG_EXIF_PREFIX.length) === JPEG_EXIF_PREFIX;
      const tiff = prefixed ? chunk.subarray(JPEG_EXIF_PREFIX.length) : chunk;
      return tiff.length < TIFF_HEADER_SIZE ? null : tiff;
    }
    // A chunk with an odd size is followed by one padding byte.
    offset = start + size + (size % 2);
  }
  return null;
}
