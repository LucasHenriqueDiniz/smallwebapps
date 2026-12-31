/** One dropped file, turned into what the list shows and hands back. */
import { heifExif } from "@/lib/heif";
import { LOAD_FAILED } from "@/lib/load-failed";
import { openPicture } from "@/lib/picture";
import { cleanJpeg } from "@/tools/remove-photo-metadata/jpeg";
import { writeJpg, type Drawn } from "./canvas";
import { fitsInJpeg, uprightTiff, withExif } from "./exif";
import { BROKEN, inspect, isDisplayP3, otherPictures, UNREADABLE } from "./inspect";
import { decodeWithLibrary, NotLoaded } from "./library";

export type Converted = Omit<Drawn, "width" | "height"> & {
  original: File;
  problem: null;
  /** The JPG with the notes of the photo in it, and without them. */
  kept: Blob;
  bare: Blob;
  /** Null for a JPG that was handed back without being drawn. */
  size: { width: number; height: number } | null;
  remarks: string[];
};
export type Photo = Converted | { original: File; problem: string };

const TOO_LARGE = "This picture is too large for this browser.";

/** A part of the file this cannot follow is left out, and the picture still comes. */
function attempt<T>(read: () => T, otherwise: T): T {
  try {
    return read();
  } catch {
    return otherwise;
  }
}

function alreadyJpg(original: File, bytes: Uint8Array): Converted {
  const jpg = new Blob([bytes as BlobPart], { type: "image/jpeg" });
  const bare = new Blob([cleanJpeg(bytes) as BlobPart], { type: "image/jpeg" });
  return { original, problem: null, jpg, kept: jpg, bare, thumbnail: null, size: null, isSmaller: false, remarks: ["This was a JPG already. Only its name changed."] };
}

function remarksOn(others: number, isSmaller: boolean, lostNotes: boolean): string[] {
  return [
    others > 0 && `The file holds ${others} more ${others === 1 ? "picture" : "pictures"}. This is the main one.`,
    isSmaller && "Made smaller to fit this device.",
    lostNotes && "Its notes are too long for a JPG, so they were left out.",
  ].filter((remark) => remark !== false);
}

async function draw(original: File, bytes: Uint8Array): Promise<Drawn> {
  const isP3 = attempt(() => isDisplayP3(bytes), false);
  // Safari opens a HEIC by itself, so an iPhone downloads nothing.
  const native = await openPicture(original);
  try {
    return await writeJpg(native ?? (await decodeWithLibrary(bytes)), isP3);
  } finally {
    native?.close();
  }
}

async function fromHeic(original: File, bytes: Uint8Array): Promise<Converted> {
  const { width, height, ...drawn } = await draw(original, bytes);
  const found = attempt(() => heifExif(bytes), null);
  const exif = found && fitsInJpeg(found) ? uprightTiff(found) : null;
  return {
    original,
    problem: null,
    ...drawn,
    kept: exif ? withExif(drawn.jpg, exif) : drawn.jpg,
    bare: drawn.jpg,
    size: { width, height },
    remarks: remarksOn(attempt(() => otherPictures(bytes), 0), drawn.isSmaller, Boolean(found) && !exif),
  };
}

export async function convert(original: File): Promise<Photo> {
  const refused = (problem: string): Photo => ({ original, problem });
  const bytes = await original.arrayBuffer().then((buffer) => new Uint8Array(buffer), () => null);
  if (!bytes) return refused(UNREADABLE);
  const found = inspect(bytes);
  if (found.kind === "refused") return refused(found.problem);
  try {
    return found.kind === "jpeg" ? alreadyJpg(original, bytes) : await fromHeic(original, bytes);
  } catch (error) {
    if (error instanceof NotLoaded) return refused(LOAD_FAILED);
    return refused(error instanceof Error && error.message === "Too large" ? TOO_LARGE : BROKEN);
  }
}
