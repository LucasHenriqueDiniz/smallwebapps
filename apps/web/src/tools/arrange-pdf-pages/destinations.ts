/**
 * A link by name is looked up in the finished file, which has the names of the
 * first file only: from an added file it would open a page of the first. So each
 * such link is written out as the page it means before the files are joined.
 */
import { PDFArray, PDFDict, PDFHexString, PDFName, PDFString, type PDFDocument, type PDFObject } from "pdf-lib";

const name = PDFName.of;
const asText = (value: PDFObject | undefined) =>
  value instanceof PDFName || value instanceof PDFString || value instanceof PDFHexString ? value.decodeText() : null;
const dictAt = (dict: PDFDict, key: string) => {
  const value = dict.lookup(name(key));
  return value instanceof PDFDict ? value : undefined;
};

/** Every place the file gives a name to, from the two ways of listing them. */
function placesOf({ catalog, context }: PDFDocument): Map<string, PDFArray> {
  const places = new Map<string, PDFArray>();
  const keep = (key: PDFObject | undefined, value: PDFObject | undefined) => {
    const found = context.lookup(value);
    const place = found instanceof PDFDict ? found.lookup(name("D")) : found;
    const text = asText(context.lookup(key));
    if (text !== null && place instanceof PDFArray) places.set(text, place);
  };
  const seen = new Set<PDFDict>();
  const walk = (node: PDFDict | undefined) => {
    if (!node || seen.has(node)) return;
    seen.add(node);
    const pairs = node.lookup(name("Names"));
    if (pairs instanceof PDFArray) for (let i = 0; i + 1 < pairs.size(); i += 2) keep(pairs.get(i), pairs.get(i + 1));
    const kids = node.lookup(name("Kids"));
    if (kids instanceof PDFArray) kids.asArray().forEach((kid) => walk(context.lookupMaybe(kid, PDFDict)));
  };
  walk(dictAt(catalog, "Names") && dictAt(dictAt(catalog, "Names")!, "Dests"));
  dictAt(catalog, "Dests")?.entries().forEach(([key, value]) => keep(key, value));
  return places;
}

/** Writes the page where `key` held a name. A name the file does not list would be answered by another file, so it goes. */
function spellOut(dict: PDFDict, key: string, places: ReadonlyMap<string, PDFArray>): boolean {
  const wanted = asText(dict.lookup(name(key)));
  if (wanted === null) return false;
  const place = places.get(wanted);
  if (place) dict.set(name(key), place);
  else dict.delete(name(key));
  return true;
}

/** Whether this action, or one that follows it, held a name. */
function follow(action: PDFDict | undefined, places: ReadonlyMap<string, PDFArray>, seen = new Set<PDFDict>()): boolean {
  if (!action || seen.has(action)) return false;
  seen.add(action);
  const isWritten = action.lookup(name("S")) === name("GoTo") && spellOut(action, "D", places);
  return follow(dictAt(action, "Next"), places, seen) || isWritten;
}

/** The same file with no link by name, or the file as it came when it has none or cannot be read here. */
async function plainLinks(file: Blob): Promise<Blob> {
  const { PDFDocument } = await import("pdf-lib");
  try {
    const doc = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
    const places = placesOf(doc);
    const links = doc.getPages().flatMap(({ node }) => node.Annots()?.asArray() ?? []).map((ref) => doc.context.lookup(ref)).filter((one) => one instanceof PDFDict);
    // Each one is written out, so none is skipped once a first one was.
    const written = links.map((link) => [spellOut(link, "Dest", places), follow(dictAt(link, "A"), places)].some(Boolean));
    if (!written.includes(true)) return file;
    return new Blob([(await doc.save({ updateFieldAppearances: false })) as BlobPart], { type: "application/pdf" });
  } catch {
    return file;
  }
}

/** The files as qpdf should get them. The first is the base: its own names go with it. */
export const readyToJoin = (files: readonly Blob[]) => Promise.all(files.map((file, i) => (i === 0 ? file : plainLinks(file))));
