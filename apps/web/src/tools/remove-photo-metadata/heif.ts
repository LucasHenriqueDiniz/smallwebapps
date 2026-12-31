/**
 * HEIC, what an iPhone saves, and AVIF. Both are boxes that point at each other by
 * position in the file, so nothing can be taken out without moving the rest. The
 * notes are written over instead: same size, nothing left to read.
 */
import { asciiBytes } from "@/lib/bytes";
import { boxesIn, itemPlaces, itemsIn, metaBoxes, type Box, type Extent } from "@/lib/heif";

/** A TIFF block with no entries, after the four bytes that say where it begins. */
const EMPTY_EXIF = [0, 0, 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 0, 0, 0, 0, 0];
const SPACE = 0x20;
/** What draws the picture. Phones add boxes of their own beside these: a clip with sound, the place, a serial number. */
const NEEDED = new Set(["ftyp", "meta", "mdat", "moov"]);
const NOTES_IN_A_SEQUENCE = new Set(["udta", "meta", "uuid"]);

type Note = { kind: "exif" | "text"; pieces: Extent[] };
type Contents = { notes: Note[]; items: Extent[] };

/** EXIF, and XMP saved as a document. */
const NOTE_KINDS: Record<string, Note["kind"]> = { Exif: "exif", mime: "text", "uri ": "text" };

function contentsOf(bytes: Uint8Array): Contents {
  const inner = metaBoxes(bytes);
  const box = (name: string) => inner.find(({ type }) => type === name);
  const [iinf, iloc] = [box("iinf"), box("iloc")];
  if (!iinf || !iloc) throw new Error("Broken HEIF");
  const places = itemPlaces(bytes, iloc, box("idat"));
  const notes = [...itemsIn(bytes, iinf)].flatMap(([id, { type }]) =>
    type in NOTE_KINDS ? [{ kind: NOTE_KINDS[type], pieces: places.get(id) ?? [] }] : []);
  return { notes, items: [...places.values()].flat() };
}

/** Empties a box and names it "free", which is how the format spells unused space. */
function empty(bytes: Uint8Array, { at, start, end }: Box) {
  bytes.fill(0, start, end);
  bytes.set(asciiBytes("free"), at + 4);
}

/** Whatever no item points at: pieces of an older version, or something hidden between two pictures. */
function emptyGaps(bytes: Uint8Array, box: Extent, items: readonly Extent[]) {
  let at = box.start;
  for (const { start, end } of [...items].sort((a, b) => a.start - b.start)) {
    if (start > at) bytes.fill(0, at, Math.min(start, box.end));
    at = Math.max(at, end);
  }
  if (at < box.end) bytes.fill(0, at, box.end);
}

export function cleanHeif(bytes: Uint8Array): Uint8Array {
  const cleaned = bytes.slice();
  const boxes = boxesIn(bytes, 0, bytes.length);
  const { notes, items } = contentsOf(bytes);
  const film = boxes.find(({ type }) => type === "moov");
  for (const box of boxes) {
    if (!NEEDED.has(box.type)) empty(cleaned, box);
    // A burst or an animation points into this box from elsewhere, so its gaps are not gaps.
    if (box.type === "mdat" && !film) emptyGaps(cleaned, box, items);
  }
  if (film) boxesIn(bytes, film.start, film.end).filter(({ type }) => NOTES_IN_A_SEQUENCE.has(type)).forEach((box) => empty(cleaned, box));
  cleaned.fill(0, boxes.at(-1)!.end);
  for (const { kind, pieces } of notes) {
    pieces.forEach(({ start, end }, piece) => {
      cleaned.fill(kind === "text" ? SPACE : 0, start, end);
      if (kind === "exif" && piece === 0 && end - start >= EMPTY_EXIF.length) cleaned.set(EMPTY_EXIF, start);
    });
  }
  return cleaned;
}
