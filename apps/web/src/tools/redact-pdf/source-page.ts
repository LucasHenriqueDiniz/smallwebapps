/** One page of the original, read into what the rest needs to judge and copy it. */
import { PDFArray, PDFDict, PDFHexString, PDFName, PDFNumber, PDFRawStream, PDFString, type PDFPageLeaf } from "pdf-lib";
import { decoded, dictIn } from "./resources";
import { holds, overlap, type Rect } from "./shown";

const name = PDFName.of;

export const inherited = (node: PDFPageLeaf, key: string) => node.getInheritableAttribute(name(key));

export function resourcesOf(node: PDFPageLeaf): PDFDict {
  const value = node.context.lookup(inherited(node, "Resources"));
  return value instanceof PDFDict ? value : PDFDict.withContext(node.context);
}

/** All the instructions of the page, one after the other. */
export function contentOf(node: PDFPageLeaf): Uint8Array {
  const value = node.lookup(name("Contents"));
  const streams = value instanceof PDFArray ? value.asArray().map((ref) => node.context.lookup(ref)) : [value];
  const parts = streams.filter((one) => one instanceof PDFRawStream).map(decoded);
  const whole = new Uint8Array(parts.reduce((length, part) => length + part.length + 1, 0));
  let at = 0;
  for (const part of parts) {
    whole.set(part, at);
    // Two streams must not run into each other's words.
    whole[at + part.length] = 10;
    at += part.length + 1;
  }
  return whole;
}

function rectOf(node: PDFPageLeaf, key: string): Rect | undefined {
  const value = node.context.lookup(inherited(node, key));
  if (!(value instanceof PDFArray) || value.size() !== 4) return undefined;
  const [a, b, c, d] = value.asArray().map((one) => (node.context.lookup(one) as PDFNumber).asNumber());
  return [Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)];
}

/** What of the page can be seen, and whether that leaves some of it out. */
export function boundsOf(node: PDFPageLeaf): { shown: Rect; isCropped: boolean } {
  const media = rectOf(node, "MediaBox") ?? [0, 0, 612, 792];
  const crop = rectOf(node, "CropBox") ?? media;
  return { shown: overlap(media, crop), isCropped: !holds(crop, media) };
}

function annotationsOf(node: PDFPageLeaf): PDFDict[] {
  const list = node.lookup(name("Annots"));
  if (!(list instanceof PDFArray)) return [];
  return list.asArray().map((ref) => node.context.lookup(ref)).filter((one) => one instanceof PDFDict);
}

const isLink = (annotation: PDFDict) => annotation.lookup(name("Subtype")) === name("Link") && !annotation.has(name("AP"));

const HIDDEN = 2;

/** Whether anything of it shows. A certificate signature usually sits on the page with no size at all. */
function isSeen(annotation: PDFDict): boolean {
  const flags = annotation.lookup(name("F"));
  if (flags instanceof PDFNumber && flags.asNumber() & HIDDEN) return false;
  const rect = annotation.lookup(name("Rect"));
  if (!(rect instanceof PDFArray) || rect.size() !== 4) return true;
  const [a, b, c, d] = rect.asArray().map((one) => (annotation.context.lookup(one) as PDFNumber).asNumber());
  return a !== c && b !== d;
}

/** A field or a comment is part of how the page looks. A link is not. */
export const hasMarkings = (node: PDFPageLeaf) => annotationsOf(node).some((annotation) => !isLink(annotation) && isSeen(annotation));

const plain = (address: string) => {
  try {
    return decodeURIComponent(address.replace(/\+/g, " "));
  } catch {
    return address;
  }
};

export type WebLink = { rect: number[]; uri: PDFString | PDFHexString };

/** The links to web and mail addresses, read so they can be written anew. One that repeats a covered word is left behind. */
export function webLinks(node: PDFPageLeaf, mentions: (text: string) => boolean): WebLink[] {
  return annotationsOf(node).filter(isLink).flatMap((annotation) => {
    const action = dictIn(annotation, "A");
    const uri = action?.lookup(name("URI"));
    const rect = annotation.lookup(name("Rect"));
    if (!(uri instanceof PDFString || uri instanceof PDFHexString) || !(rect instanceof PDFArray)) return [];
    const address = uri.decodeText();
    if (!/^(https?|mailto):/i.test(address) || mentions(plain(address))) return [];
    return [{ rect: rect.asArray().map((one) => (node.context.lookup(one) as PDFNumber).asNumber()), uri }];
  });
}
