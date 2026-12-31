/** Every way a copy could carry more than pictures of its pages, each refused. */
import { PDFDocument, PDFName, PDFString, type PDFObject } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { checkCopy, CheckFailed } from "./check";
import { rebuild } from "./rebuild";
import { PIXEL } from "./test-files";

const SECRET = "482-11-9034";
const name = (key: string) => PDFName.of(key);

const good = () => rebuild(2, async () => ({ bytes: new Uint8Array(PIXEL), type: "png", width: 612, height: 792 }));

/** A good copy with something added to it, as a mistake of ours would. */
async function spoiled(change: (doc: PDFDocument) => Promise<void> | void) {
  const doc = await PDFDocument.load(await good(), { updateMetadata: false });
  await change(doc);
  return doc.save();
}

const refuses = async (change: Parameters<typeof spoiled>[0], why: string) => {
  await expect(checkCopy(await spoiled(change), 2)).rejects.toThrow(new CheckFailed(why));
};

const put = (doc: PDFDocument, value: unknown) => doc.context.register(doc.context.obj(value as never));
const firstPage = (doc: PDFDocument) => doc.getPage(0).node;
const draws = (doc: PDFDocument, content: string) => firstPage(doc).addContentStream(doc.context.register(doc.context.flateStream(content)));
const imageOf = (doc: PDFDocument) => {
  const held = firstPage(doc).Resources()!.lookup(name("XObject")) as unknown as { values: () => PDFObject[] };
  return doc.context.lookup(held.values()[0]) as unknown as { dict: { set: (key: PDFName, value: PDFObject) => void } };
};

describe("the look at the finished copy", () => {
  it("passes what the tool writes, also after being read and saved again", async () => {
    await expect(checkCopy(await good(), 2)).resolves.toBeUndefined();
    await expect(checkCopy(await spoiled(() => {}), 2)).resolves.toBeUndefined();
  });

  it("refuses a copy with a page missing", async () => {
    await expect(checkCopy(await good(), 3)).rejects.toThrow(new CheckFailed("a page is missing"));
  });

  it.each(["Names", "Outlines", "AcroForm", "Metadata", "StructTreeRoot", "OCProperties", "PieceInfo"])("refuses %s in the document", async (key) => {
    await refuses((doc) => doc.catalog.set(name(key), put(doc, {})), "more than pages in the document");
  });

  it("refuses anything else in the list of pages", async () => {
    await refuses((doc) => doc.catalog.Pages().set(name("Resources"), doc.context.obj({})), "more than pages in the document");
  });

  it("refuses a title or an author", async () => {
    await refuses((doc) => void (doc.context.trailerInfo.Info = put(doc, { Title: PDFString.of(SECRET) })), "a title or an author");
  });

  it("refuses a note or a link on a page", async () => {
    await refuses((doc) => firstPage(doc).addAnnot(put(doc, { Type: "Annot", Subtype: "Link", Rect: [0, 0, 9, 9] })), "a link or a note on page 1");
  });

  it("refuses anything else hung on a page", async () => {
    await refuses((doc) => firstPage(doc).set(name("PieceInfo"), put(doc, {})), "more than a picture on page 1");
  });

  it("refuses a font", async () => {
    await refuses((doc) => doc.getPage(0).drawText("x"), "a font on page 1");
  });

  it("refuses words written without naming a font", async () => {
    await refuses((doc) => draws(doc, `BT (${SECRET}) Tj ET`), "more than the drawing of its picture on page 1");
  });

  it("refuses something written beside the drawing instructions", async () => {
    await refuses((doc) => firstPage(doc).addContentStream(doc.context.register(doc.context.flateStream(" ", { Note: PDFString.of(SECRET) }))), "no drawing on page 1");
  });

  it("refuses the picture painted twice", async () => {
    await refuses((doc) => draws(doc, "q /Again Do Q"), "more than the drawing of its picture on page 1");
  });

  it("refuses a second picture, and a page with none", async () => {
    await refuses(async (doc) => doc.getPage(0).drawImage(await doc.embedPng(PIXEL)), "not one picture on page 1");
    await refuses((doc) => firstPage(doc).set(name("Resources"), doc.context.obj({})), "not one picture on page 1");
  });

  it("refuses a drawing made of instructions where the picture should be", async () => {
    await refuses((doc) => imageOf(doc).dict.set(name("Subtype"), name("Form")), "something other than a picture on page 1");
  });

  it("refuses a picture with something hung on it", async () => {
    await refuses((doc) => imageOf(doc).dict.set(name("Metadata"), put(doc, {})), "more than a picture on page 1");
  });

  it("refuses anything else among what the page draws with", async () => {
    await refuses((doc) => firstPage(doc).Resources()!.set(name("ExtGState"), doc.context.obj({ G: { ca: 0 } })), "more than a picture on page 1");
    await refuses((doc) => firstPage(doc).Resources()!.set(name("Properties"), doc.context.obj({})), "more than a picture on page 1");
  });

  it("takes a picture with see-through dots, which keeps them in a second one, and nothing else there", async () => {
    const gray = { Type: "XObject", Subtype: "Image", Width: 1, Height: 1, ColorSpace: "DeviceGray", BitsPerComponent: 8 };
    const mask = (dict: object) => (doc: PDFDocument) => imageOf(doc).dict.set(name("SMask"), doc.context.register(doc.context.flateStream(new Uint8Array([128]), dict as never)));
    await expect(checkCopy(await spoiled(mask(gray)), 2)).resolves.toBeUndefined();
    await refuses(mask({ Note: PDFString.of(SECRET) }), "something other than a picture on page 1");
  });

  it("refuses an object that no page uses", async () => {
    await refuses((doc) => void put(doc, { Note: PDFString.of(SECRET) }), "something that is not a page or its picture");
  });
});
