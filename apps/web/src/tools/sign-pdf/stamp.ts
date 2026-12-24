import { openPicture } from "@/lib/picture";
import { dropPaper, inkBounds, type Color } from "./ink";
import type { Shape } from "./place";

/** Something to put on a page: a signature, a name or a date, as a picture without a background. */
export type Stamp = {
  id: number;
  kind: "signature" | "text";
  name: string;
  picture: Blob;
  url: string;
  shape: Shape;
  /** Of text, how high the ink is beside its letter size, so a dash stays thin and "xo" stays small. */
  inkHeight: number;
};
export type NewStamp = Omit<Stamp, "id" | "url">;

export type Ink = "black" | "blue";
export const INKS: Record<Ink, Color> = { black: [17, 20, 30], blue: [24, 62, 168] };
export const cssOf = (ink: Ink) => `rgb(${INKS[ink].join(" ")})`;

/** In shares of the width of the pad. */
type Point = readonly [x: number, y: number];
export type Stroke = Point[];

/** Tall enough to print sharp at the width of a page. */
const TEXT_HEIGHT = 160;
const PHOTO_AREA = 1_500_000;
/** More than this is not writing on paper, it is a picture of something else. */
const MOST_INK = 0.35;

function newCanvas(width: number, height: number) {
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.ceil(width), height: Math.ceil(height) });
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("No room for a canvas");
  return { canvas, context };
}

/** Cuts the empty space around the ink and makes a PNG of the rest. Null when nothing is there. */
async function cutOut(context: CanvasRenderingContext2D, stamp: Pick<NewStamp, "kind" | "name">): Promise<NewStamp | null> {
  const { width, height } = context.canvas;
  const bounds = inkBounds(context.getImageData(0, 0, width, height));
  if (!bounds) return null;
  const { canvas, context: cut } = newCanvas(bounds.w, bounds.h);
  cut.drawImage(context.canvas, -bounds.x, -bounds.y);
  const picture = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  return picture && { ...stamp, picture, shape: bounds.w / bounds.h, inkHeight: bounds.h / TEXT_HEIGHT };
}

/** Width over height of the pad people draw on. */
export const PAD_SHAPE = 5 / 2;
/** Of the pen, in shares of the width of the pad. */
const THICKNESS = 1 / 135;

/**
 * Draws strokes on a canvas this wide, as one smooth line each: the points become
 * the bends and the middles between them the stops.
 */
export function drawStrokes(context: CanvasRenderingContext2D, strokes: readonly Stroke[], width: number) {
  context.scale(width, width);
  Object.assign(context, { lineWidth: THICKNESS, lineCap: "round", lineJoin: "round" });
  for (const stroke of strokes) {
    const [first] = stroke;
    const last = stroke[stroke.length - 1];
    context.beginPath();
    context.moveTo(...first);
    for (let i = 1; i < stroke.length - 1; i++) {
      const [[x, y], [nextX, nextY]] = [stroke[i], stroke[i + 1]];
      context.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
    }
    context.lineTo(...last);
    context.stroke();
  }
}

/** The pad is small on a phone, so the strokes are drawn again larger for the file. */
const DRAWN_WIDE = 1600;

export function stampOfStrokes(strokes: readonly Stroke[], ink: Ink) {
  const { context } = newCanvas(DRAWN_WIDE, DRAWN_WIDE / PAD_SHAPE);
  context.strokeStyle = cssOf(ink);
  drawStrokes(context, strokes, DRAWN_WIDE);
  return cutOut(context, { kind: "signature", name: "Drawn signature" });
}

export async function stampOfText(text: string, font: string, ink: Ink, kind: Stamp["kind"]) {
  const inFont = `${TEXT_HEIGHT}px ${font}`;
  // Nothing on the page may be using the font yet, and a canvas does not wait for one.
  await document.fonts.load(inFont, text).catch(() => []);
  const { context: ruler } = newCanvas(1, 1);
  ruler.font = inFont;
  // Handwriting leans out of its own box on both sides.
  const { canvas, context } = newCanvas(ruler.measureText(text).width + TEXT_HEIGHT * 2, TEXT_HEIGHT * 3);
  Object.assign(context, { font: inFont, fillStyle: cssOf(ink), textBaseline: "middle" });
  context.fillText(text, TEXT_HEIGHT, canvas.height / 2);
  return cutOut(context, { kind, name: text });
}

/** A signature on paper, photographed. Says why when it cannot be used. */
export async function stampOfPhoto(file: File, ink: Ink): Promise<NewStamp | string> {
  const picture = await openPicture(file);
  if (!picture) return "This browser cannot open this picture. Use a JPG or a PNG.";
  const scale = Math.min(1, Math.sqrt(PHOTO_AREA / (picture.width * picture.height)));
  const { canvas, context } = newCanvas(picture.width * scale, picture.height * scale);
  // A PNG with no background would read as black paper.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  if (dropPaper(pixels, INKS[ink]) > MOST_INK) return "This does not look like writing on paper. Sign a white sheet with a dark pen and photograph only that.";
  context.putImageData(pixels, 0, 0);
  return (await cutOut(context, { kind: "signature", name: "Signature from a photo" })) ?? "No ink was found on the paper. Use a darker pen, or get closer.";
}
