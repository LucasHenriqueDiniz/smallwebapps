/** What a piece of page takes from its resources, and nothing else of them. */
import { decodePDFRawStream, PDFArray, PDFDict, PDFName, PDFNumber, PDFRawStream, PDFRef, type PDFContext, type PDFObject } from "pdf-lib";
import { namesIn } from "./content";

/** Something that cannot be taken apart safely. Its page becomes a picture. */
export class Unsafe extends Error {
  constructor(readonly why: "layers" | "unsafe" = "unsafe") {
    super(why);
  }
}

const KINDS = ["XObject", "Font", "Pattern", "Shading", "ExtGState", "ColorSpace", "Properties"];
/** Used by every color of their family without being named. */
const ALWAYS = new Set(["DefaultGray", "DefaultRGB", "DefaultCMYK"]);
const name = PDFName.of;

export const dictIn = (dict: PDFDict, key: string) => {
  const value = dict.lookup(name(key));
  return value instanceof PDFDict ? value : undefined;
};
const nameIn = (dict: PDFDict, key: string) => {
  const value = dict.lookup(name(key));
  return value instanceof PDFName ? value.decodeText() : "";
};

export function decoded(stream: PDFRawStream): Uint8Array {
  const parms = stream.dict.lookup(name("DecodeParms"));
  const all = parms instanceof PDFArray ? parms.asArray().map((one) => stream.dict.context.lookup(one)) : [parms];
  // pdf-lib does not undo these, and would hand over scrambled instructions without saying so.
  const predicts = all.some((one) => one instanceof PDFDict && (one.lookupMaybe(name("Predictor"), PDFNumber)?.asNumber() ?? 1) > 1);
  if (predicts) throw new Unsafe();
  try {
    return decodePDFRawStream(stream).decode();
  } catch {
    throw new Unsafe();
  }
}

/** A form and a tiled pattern have instructions of their own. An image does not. */
export const isDrawing = (value: PDFObject | undefined): value is PDFRawStream =>
  value instanceof PDFRawStream && (nameIn(value.dict, "Subtype") === "Form" || value.dict.lookup(name("PatternType"))?.toString() === "1");

export const glyphsOf = (font: PDFDict) =>
  (dictIn(font, "CharProcs")?.values() ?? []).map((ref) => font.context.lookup(ref)).filter((glyph) => glyph instanceof PDFRawStream);

export const isType3 = (value: PDFObject | undefined): value is PDFDict => value instanceof PDFDict && nameIn(value, "Subtype") === "Type3";

/** The group a graphics state takes its see-through shape from. */
export const maskOf = (value: PDFObject | undefined) => {
  const mask = value instanceof PDFDict ? dictIn(value, "SMask") : undefined;
  return mask?.get(name("G"));
};

/** Instructions that look their names up where the thing is used, because it brought no resources. */
function borrowing(context: PDFContext, value: PDFObject | undefined): Uint8Array[] {
  if (isDrawing(value)) return value.dict.has(name("Resources")) ? [] : [decoded(value)];
  if (isType3(value)) return value.has(name("Resources")) ? [] : glyphsOf(value).map(decoded);
  const group = maskOf(value);
  return group ? borrowing(context, context.lookup(group)) : [];
}

export type Used = Map<string, Map<PDFName, PDFObject>>;

export function usedEntries(resources: PDFDict, contents: readonly Uint8Array[]): Used {
  const used: Used = new Map(KINDS.map((kind) => [kind, new Map()]));
  const named = new Set<string>();
  const waiting = [...contents];
  let next: Uint8Array | undefined;
  while ((next = waiting.pop())) {
    namesIn(next).forEach((one) => named.add(one));
    for (const [kind, taken] of used) {
      for (const [key, value] of dictIn(resources, kind)?.entries() ?? []) {
        if (taken.has(key) || !(named.has(key.decodeText()) || ALWAYS.has(key.decodeText()))) continue;
        taken.set(key, value);
        waiting.push(...borrowing(resources.context, resources.context.lookup(value)));
      }
    }
  }
  return used;
}

/** Every picture, form and pattern these instructions can end up drawing. */
export function reachable(resources: PDFDict, contents: readonly Uint8Array[], found = new Set<PDFRef>()): Set<PDFRef> {
  const { context } = resources;
  const visit = (ref: PDFObject | undefined) => {
    if (!(ref instanceof PDFRef) || found.has(ref)) return;
    found.add(ref);
    const value = context.lookup(ref);
    if (isDrawing(value)) into(dictIn(value.dict, "Resources"), () => [decoded(value)]);
  };
  const into = (own: PDFDict | undefined, read: () => Uint8Array[]) => {
    if (own) reachable(own, read(), found);
  };
  for (const [kind, taken] of usedEntries(resources, contents)) {
    for (const ref of taken.values()) {
      const value = context.lookup(ref);
      if (kind === "XObject" || kind === "Pattern") visit(ref);
      else if (kind === "ExtGState") visit(maskOf(value));
      else if (kind === "Font" && isType3(value)) into(dictIn(value, "Resources"), () => glyphsOf(value).map(decoded));
    }
  }
  return found;
}
