import { holdsText } from "@/lib/find-bytes";
import { heifExif } from "@/lib/heif";
import { webpExif } from "@/lib/webp-exif";
import { cleanPhoto, formatOf, type PhotoFormat } from "./clean";
import { notesIn, type Notes, type RawNotes } from "./notes";

export type CleanedPhoto = {
  original: File;
  notes: Notes;
  /** What came out. Null when the file could not be cleaned, and `problem` says why. */
  cleaned: File | null;
  problem: string | null;
  /** How many bytes are gone, or written over. */
  changed: number;
};

const NOTHING: Notes = { place: null, camera: null, taken: null, others: [], count: 0 };
const NOT_SUPPORTED = "Only JPG, PNG, WebP, HEIC and AVIF photos can be cleaned. Save this one as a JPG first.";
const UNREADABLE = "This could not be read. If it is a folder, open it and choose the photos inside.";
const BROKEN = "This file is damaged, so it was left alone.";
const NOT_CLEAN = "Some notes would not come out of this file, so it was left alone. Save it as a JPG and try again.";

/** exifr opens a JPEG and a PNG by itself. In the other two, the block it reads has to be found for it. */
const exifBlock: Record<PhotoFormat, (bytes: Uint8Array) => Uint8Array | null> = {
  jpeg: (bytes) => bytes,
  png: (bytes) => bytes,
  webp: webpExif,
  heif: heifExif,
};

export async function readNotes(bytes: Uint8Array, format: PhotoFormat): Promise<Notes> {
  const { default: exifr } = await import("exifr");
  const block = exifBlock[format](bytes);
  // A block exifr cannot follow has nothing to show, and is taken out all the same.
  const raw: RawNotes | undefined = block ? await exifr.parse(block, { tiff: true, exif: true, gps: true, iptc: true, xmp: true, ihdr: false }).catch(() => undefined) : undefined;
  return notesIn(raw);
}

/** How every XMP note begins, wherever a format keeps it. */
const XMP = "<x:xmpmeta";

/** A HEIC keeps its size, so what was written over is counted instead. */
function countChanged(before: Uint8Array, after: Uint8Array): number {
  if (before.length !== after.length) return before.length - after.length;
  return after.reduce((total, byte, i) => (byte === before[i] ? total : total + 1), 0);
}

const cleanName = (name: string) => name.replace(/(\.[^.]+)?$/, (extension) => `-clean${extension}`);

export async function cleanFile(original: File): Promise<CleanedPhoto> {
  const refused = (problem: string, notes = NOTHING): CleanedPhoto => ({ original, notes, cleaned: null, problem, changed: 0 });
  const bytes = await original.arrayBuffer().then((buffer) => new Uint8Array(buffer), () => null);
  if (!bytes) return refused(UNREADABLE);
  const format = formatOf(bytes);
  if (!format) return refused(NOT_SUPPORTED);
  let notes = NOTHING;
  try {
    notes = await readNotes(bytes, format);
    const result = cleanPhoto(bytes, format);
    // The promise of the page, checked on the file that is about to be handed back.
    if ((await readNotes(result, format)).count > 0 || holdsText(result, XMP)) return refused(NOT_CLEAN, notes);
    const cleaned = new File([result as BlobPart], cleanName(original.name), { type: original.type || `image/${format}` });
    return { original, notes, cleaned, problem: null, changed: countChanged(bytes, result) };
  } catch {
    return refused(BROKEN, notes);
  }
}
