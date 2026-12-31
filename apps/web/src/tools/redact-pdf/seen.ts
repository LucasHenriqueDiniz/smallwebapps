/**
 * Whether a page shows all that it holds, read from the list of what pdf.js draws
 * for it. Kept as it is, a page carries everything in its instructions, also what
 * its edges, a clip or a later box hide. Any doubt answers no.
 */
import type { PDFPageProxy } from "pdfjs-dist";
import type { Expected } from "./draws";
import type { Rect } from "./geometry";
import { graphics, type Handler } from "./graphics";
import { path, picture, write } from "./judge";
import { painted } from "./painted";
import { textOps, type Font, type Glyph } from "./text-state";

export type Ops = Record<string, number>;

const PICTURES = ["paintImageXObject", "paintInlineImageXObject", "paintImageMaskXObject", "paintSolidColorImageMask"];
/** Forms in which pdf.js can gather pictures. They are not looked into, so they are not trusted. */
const GATHERED = ["paintImageXObjectRepeat", "paintImageMaskXObjectRepeat", "paintImageMaskXObjectGroup", "paintInlineImageXObjectGroup"];

function judges(page: PDFPageProxy, ops: Ops) {
  const { pen, handlers } = graphics(page.view as Rect, (name) => page.commonObjs.get(name) as Font);
  const canvas = painted();
  const drawn: Expected = { images: 0, texts: 0 };
  const image: Handler = () => {
    // A picture that shapes a see-through effect is not one the page's own instructions ask for.
    if (!pen.isInMask()) drawn.images++;
    return picture(pen, canvas);
  };
  const all: Record<string, Handler> = {
    ...handlers,
    constructPath: (args) => path(pen, canvas, ops, args),
    showText: ([glyphs]) => {
      drawn.texts++;
      return write(pen, canvas, glyphs as (Glyph | number)[]);
    },
    // A repeated tile carries all of its drawing, however little of it is filled.
    setFillColorN: ([kind]) => kind !== "TilingPattern",
    setStrokeColorN: ([kind]) => kind !== "TilingPattern",
    ...Object.fromEntries(PICTURES.map((name) => [name, image])),
    ...Object.fromEntries(GATHERED.map((name) => [name, () => false])),
  };
  return { pen, canvas, drawn, handlers: all };
}

export async function showsAll(page: PDFPageProxy, ops: Ops, expected: Expected): Promise<boolean> {
  // Annotations are judged apart. pdf.js numbers "no annotations" 0.
  const { fnArray, argsArray } = await page.getOperatorList({ annotationMode: 0 });
  const names = new Map(Object.entries(ops).map(([name, code]) => [code, name]));
  const { pen, canvas, drawn, handlers } = judges(page, ops);
  for (let i = 0; i < fnArray.length; i++) {
    const name = names.get(fnArray[i]) ?? "";
    if (textOps[name]) pen.now = { ...pen.now, text: textOps[name](pen.now.text, (argsArray[i] ?? []) as number[]) };
    if (handlers[name]?.(argsArray[i] as unknown[]) === false) return false;
  }
  // Fewer than the instructions ask for: pdf.js passed over something, and nobody looked at it.
  return drawn.images === expected.images && drawn.texts >= expected.texts && !canvas.hasBareLetters();
}
