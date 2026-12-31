/** The two things a JPEG from a canvas lacks: how big it prints, and a size under a limit. */

const START = [0xff, 0xd8];
const APP0 = 0xe0;
const APP1 = 0xe1;

/** A JFIF header saying this many dots to the inch. */
function jfif(dpi: number): number[] {
  const [high, low] = [dpi >> 8, dpi & 0xff];
  return [0xff, APP0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 1, high, low, high, low, 0, 0];
}

/**
 * The same picture with its resolution written in. The headers a browser put
 * there are dropped: some write an EXIF block that says 72, and a print program
 * may believe it.
 */
export function withDensity(bytes: Uint8Array, dpi: number): Uint8Array {
  if (bytes[0] !== START[0] || bytes[1] !== START[1]) throw new Error("Not a JPEG");
  let at = 2;
  while (bytes[at] === 0xff && (bytes[at + 1] === APP0 || bytes[at + 1] === APP1)) at += 2 + ((bytes[at + 2] << 8) | bytes[at + 3]);
  const head = [...START, ...jfif(dpi)];
  const out = new Uint8Array(head.length + bytes.length - at);
  out.set(head);
  out.set(bytes.subarray(at), head.length);
  return out;
}

const USUAL = 0.92;
const WORST = 0.3;
const TRIES = 7;

/**
 * The best quality whose file is under `max` bytes, and over `min` where the
 * picture can reach it. Null when even the worst quality is too large.
 */
export async function withinSize(write: (quality: number) => Promise<Uint8Array>, max: number, min = 0): Promise<Uint8Array | null> {
  const usual = await write(USUAL);
  if (usual.length <= max) {
    if (usual.length >= min) return usual;
    const finest = await write(1);
    return finest.length <= max ? finest : usual;
  }
  let best: Uint8Array | null = null;
  let [low, high] = [WORST, USUAL];
  for (let i = 0; i < TRIES; i++) {
    const quality = i === 0 ? low : (low + high) / 2;
    const file = await write(quality);
    if (file.length <= max) [best, low] = [file, quality];
    else if (i === 0) return null;
    else high = quality;
  }
  return best;
}
