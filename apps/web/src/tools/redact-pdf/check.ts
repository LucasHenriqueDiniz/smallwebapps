/** Reads the finished copy back and refuses it unless it is its pages, one picture on each, and nothing else. */
import { decodePDFRawStream, PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream, PDFRef } from "pdf-lib";

export class CheckFailed extends Error {}

function expect(isSo: unknown, what: string): asserts isSo {
  if (!isSo) throw new CheckFailed(what);
}

const holdsOnly = (dict: PDFDict, ...allowed: string[]) => dict.keys().every((key) => allowed.includes(key.decodeText()));
const inside = (dict: PDFDict, key: string) => dict.lookupMaybe(PDFName.of(key), PDFDict)?.values() ?? [];

const PICTURE_KEYS = ["Type", "Subtype", "Width", "Height", "ColorSpace", "BitsPerComponent", "Filter", "DecodeParms", "Decode", "Length", "SMask"];
/** What putting a picture on a page takes: numbers, the picture's name and these four words. */
const DRAWING = /^(q|Q|cm|Do|\/[\w.+-]+|-?(\d+(\.\d*)?|\.\d+))$/;

function checkPicture(doc: PDFDocument, ref: unknown, number: number, seen: Set<unknown>) {
  const image = ref instanceof PDFRef ? doc.context.lookup(ref) : undefined;
  expect(image instanceof PDFRawStream && image.dict.get(PDFName.of("Subtype")) === PDFName.of("Image"), `something other than a picture on page ${number}`);
  expect(holdsOnly(image.dict, ...PICTURE_KEYS), `more than a picture on page ${number}`);
  seen.add(ref);
  // How see-through each dot is, which a picture keeps as a second one of its own.
  const mask = image.dict.get(PDFName.of("SMask"));
  if (mask) checkPicture(doc, mask, number, seen);
}

function checkDrawing(doc: PDFDocument, page: PDFDict, number: number, seen: Set<unknown>) {
  const held = page.get(PDFName.of("Contents"));
  const words = (held instanceof PDFArray ? held.asArray() : [held]).flatMap((ref) => {
    const stream = ref instanceof PDFRef ? doc.context.lookup(ref) : undefined;
    expect(stream instanceof PDFRawStream && holdsOnly(stream.dict, "Length", "Filter"), `no drawing on page ${number}`);
    seen.add(ref);
    return new TextDecoder("latin1").decode(decodePDFRawStream(stream).decode()).split(/\s+/).filter(Boolean);
  });
  expect(words.every((word) => DRAWING.test(word)) && words.filter((word) => word === "Do").length === 1, `more than the drawing of its picture on page ${number}`);
}

function checkPage(doc: PDFDocument, page: PDFDict, number: number, seen: Set<unknown>) {
  // pdf-lib gives each page an empty list of them.
  expect((page.lookupMaybe(PDFName.of("Annots"), PDFArray)?.size() ?? 0) === 0, `a link or a note on page ${number}`);
  expect(holdsOnly(page, "Type", "Parent", "MediaBox", "Resources", "Contents", "Annots"), `more than a picture on page ${number}`);
  const resources = page.lookup(PDFName.of("Resources"), PDFDict);
  expect(inside(resources, "Font").length === 0, `a font on page ${number}`);
  expect(holdsOnly(resources, "Font", "XObject", "ExtGState") && inside(resources, "ExtGState").length === 0, `more than a picture on page ${number}`);
  const pictures = inside(resources, "XObject");
  expect(pictures.length === 1, `not one picture on page ${number}`);
  checkPicture(doc, pictures[0], number, seen);
  checkDrawing(doc, page, number, seen);
}

export async function checkCopy(bytes: Uint8Array, pages: number) {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const { Root, Info } = doc.context.trailerInfo;
  expect(!Info, "a title or an author");
  expect(holdsOnly(doc.catalog, "Type", "Pages"), "more than pages in the document");
  const tree = doc.catalog.lookup(PDFName.of("Pages"), PDFDict);
  const kids = tree.lookup(PDFName.of("Kids"), PDFArray).asArray();
  expect(holdsOnly(tree, "Type", "Kids", "Count"), "more than pages in the document");
  expect(kids.length === pages && doc.getPageCount() === pages, "a page is missing");
  const seen = new Set<unknown>([Root, doc.catalog.get(PDFName.of("Pages")), ...kids]);
  kids.forEach((ref, i) => checkPage(doc, doc.context.lookup(ref, PDFDict), i + 1, seen));
  expect(doc.context.enumerateIndirectObjects().every(([ref]) => seen.has(ref)), "something that is not a page or its picture");
}
