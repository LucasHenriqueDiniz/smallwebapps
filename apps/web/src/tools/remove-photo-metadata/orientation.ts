/**
 * The one note worth keeping. A phone saves every photo the way the sensor sat
 * and writes "turn it" in the EXIF. Without that note, a portrait lies down.
 */
const ORIENTATION_TAG = 0x0112;
const SHORT = 3;
const TIFF_HEADER_SIZE = 8;
const ENTRY_SIZE = 12;
export const UPRIGHT = 1;

/** The orientation in a TIFF block, from 1 to 8. Anything missing or broken counts as upright. */
export function orientationIn(tiff: Uint8Array): number {
  if (tiff.length < TIFF_HEADER_SIZE) return UPRIGHT;
  const view = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength);
  const isLittle = view.getUint16(0) === 0x4949;
  if (!isLittle && view.getUint16(0) !== 0x4d4d) return UPRIGHT;
  const start = view.getUint32(4, isLittle);
  if (start + 2 > tiff.length) return UPRIGHT;
  const count = view.getUint16(start, isLittle);
  for (let i = 0; i < count; i++) {
    const entry = start + 2 + i * ENTRY_SIZE;
    if (entry + ENTRY_SIZE > tiff.length) break;
    if (view.getUint16(entry, isLittle) !== ORIENTATION_TAG) continue;
    const value = view.getUint16(entry + 8, isLittle);
    return value >= 1 && value <= 8 ? value : UPRIGHT;
  }
  return UPRIGHT;
}

/** A TIFF block that says how to turn the photo and nothing else. */
export function orientationOnly(orientation: number): Uint8Array {
  const view = new DataView(new ArrayBuffer(TIFF_HEADER_SIZE + 2 + ENTRY_SIZE + 4));
  view.setUint16(0, 0x4d4d);
  view.setUint16(2, 42);
  view.setUint32(4, TIFF_HEADER_SIZE);
  view.setUint16(8, 1);
  view.setUint16(10, ORIENTATION_TAG);
  view.setUint16(12, SHORT);
  view.setUint32(14, 1);
  view.setUint16(18, orientation);
  return new Uint8Array(view.buffer);
}
