/**
 * Copies what a kept page draws with into the new file. Nothing that points back
 * at the old document comes along, and resources are cut down to what is used.
 */
import { PDFArray, PDFDict, PDFHexString, PDFName, PDFNull, PDFRawStream, PDFRef, PDFString, type PDFContext, type PDFObject } from "pdf-lib";
import { unseenWords } from "./content";
import { decoded, glyphsOf, isType3, Unsafe, usedEntries } from "./resources";

/** Extras a drawing does not need, any of which can repeat words of a covered page. */
const NEVER = new Set(["Metadata", "PieceInfo", "StructParent", "StructParents", "Thumb", "OPI", "Alternates", "LastModified", "AF", "Ref"]);
/** A drawing has no business leading to any of these. */
const FOREIGN = new Set(["Page", "Pages", "Catalog", "Annot", "StructElem", "StructTreeRoot", "Filespec", "EmbeddedFile", "Outlines", "Action"]);
const LAYERS = new Set(["OCG", "OCMD"]);

export function copier(from: PDFContext, to: PDFContext, mentions: (text: string) => boolean) {
  const made = new Map<PDFRef, PDFRef>();
  const order: PDFRef[] = [];

  function copy(object: PDFObject): PDFObject {
    if (object instanceof PDFRef) return follow(object);
    if (object instanceof PDFRawStream) return stream(object);
    if (object instanceof PDFDict) return dict(object, isType3(object) ? () => glyphsOf(object).map(decoded) : undefined);
    if (object instanceof PDFArray) {
      const list = PDFArray.withContext(to);
      object.asArray().forEach((item) => list.push(copy(item)));
      return list;
    }
    if ((object instanceof PDFString || object instanceof PDFHexString) && mentions(object.decodeText())) throw new Unsafe();
    return object;
  }

  function stream(source: PDFRawStream) {
    const isPicture = source.dict.lookup(PDFName.of("Subtype")) === PDFName.of("Image");
    // Instructions of any depth, and the glyphs of a drawn font, can say in words what a covered page said.
    if (!isPicture && unseenWords(decoded(source)).some(mentions)) throw new Unsafe("hidden");
    return PDFRawStream.of(dict(source.dict, () => [decoded(source)]), source.contents);
  }

  function follow(ref: PDFRef): PDFObject {
    const known = made.get(ref);
    if (known) return known;
    const value = from.lookup(ref);
    if (!value) return PDFNull;
    const fresh = to.nextRef();
    // Named before it is copied, so a thing that uses itself does not go round for ever.
    made.set(ref, fresh);
    order.push(ref);
    to.assign(fresh, copy(value));
    return fresh;
  }

  function dict(source: PDFDict, contents?: () => Uint8Array[]): PDFDict {
    const type = source.lookup(PDFName.of("Type"));
    const kind = type instanceof PDFName ? type.decodeText() : "";
    if (LAYERS.has(kind) || source.has(PDFName.of("OC"))) throw new Unsafe("layers");
    if (FOREIGN.has(kind)) throw new Unsafe();
    const result = PDFDict.withContext(to);
    for (const [key, value] of source.entries()) {
      if (NEVER.has(key.decodeText())) continue;
      if (key !== PDFName.of("Resources")) result.set(key, copy(value));
      else {
        const own = from.lookup(value);
        if (!(own instanceof PDFDict) || !contents) throw new Unsafe();
        result.set(key, resources(own, contents()));
      }
    }
    return result;
  }

  function resources(source: PDFDict, contents: readonly Uint8Array[]): PDFDict {
    const result = PDFDict.withContext(to);
    for (const [kind, taken] of usedEntries(source, contents)) {
      if (taken.size === 0) continue;
      const list = PDFDict.withContext(to);
      taken.forEach((value, key) => list.set(key, copy(value)));
      result.set(PDFName.of(kind), list);
    }
    return result;
  }

  /** If it turns out unsafe half way, what was copied for it is taken out again. */
  function attempt<T>(work: () => T): T {
    const before = order.length;
    try {
      return work();
    } catch (reason) {
      for (const ref of order.splice(before)) {
        to.delete(made.get(ref)!);
        made.delete(ref);
      }
      throw reason;
    }
  }

  return { copy, resources, attempt };
}
