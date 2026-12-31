/** Drawing the picture and writing it as a JPG, in the colours it was taken in. */
import { canvasFor, SAFE_AREA, takesDrawing } from "@/lib/picture";
import { p3ToSrgb } from "./colour";
import type { Pixels } from "./decode";

const QUALITY = 0.92;
const THUMBNAIL_AREA = 160 * 160;
const WIDE = "display-p3";

export type Drawn = { jpg: Blob; thumbnail: Blob | null; width: number; height: number; isSmaller: boolean };

const toJpg = (canvas: HTMLCanvasElement) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
const contextOf = (canvas: HTMLCanvasElement, isWide: boolean) => canvas.getContext("2d", { colorSpace: isWide ? WIDE : "srgb" });

/** Firefox draws in sRGB only, and says so by leaving the colour space out. */
const canBeWide = () => contextOf(canvasFor({ width: 1, height: 1 }), true)?.getContextAttributes?.().colorSpace === WIDE;

/** Pixels of the library as the canvas takes them, converted when it cannot hold their colours. */
function asImageData({ data, width, height }: Pixels, isP3: boolean, isWide: boolean): ImageData {
  if (isP3 && !isWide) p3ToSrgb(data);
  return new ImageData(data as Uint8ClampedArray<ArrayBuffer>, width, height, { colorSpace: isWide ? WIDE : "srgb" });
}

async function paint(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D, source: ImageData | ImageBitmap) {
  const isWhole = source.width === canvas.width && source.height === canvas.height;
  if (source instanceof ImageData && isWhole) return context.putImageData(source, 0, 0);
  const bitmap = source instanceof ImageData ? await createImageBitmap(source) : source;
  // A JPG cannot be see-through: what nothing was painted on comes out black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  if (bitmap !== source) bitmap.close();
}

async function thumbnailOf(picture: HTMLCanvasElement, isWide: boolean): Promise<Blob | null> {
  const small = canvasFor(picture, THUMBNAIL_AREA);
  contextOf(small, isWide)?.drawImage(picture, 0, 0, small.width, small.height);
  const blob = await toJpg(small);
  small.width = 0;
  return blob;
}

/**
 * Writes the JPG at full size. If the browser cannot hold a picture that large,
 * as on an iPhone, it writes the largest one it can and says so.
 */
export async function writeJpg(picture: Pixels | ImageBitmap, isP3: boolean): Promise<Drawn> {
  const isWide = isP3 && canBeWide();
  const source = "data" in picture ? asImageData(picture, isP3, isWide) : picture;
  for (const area of [Infinity, SAFE_AREA]) {
    const canvas = canvasFor(source, area);
    const context = contextOf(canvas, isWide);
    if (!context || !takesDrawing(canvas)) continue;
    await paint(canvas, context, source);
    const jpg = await toJpg(canvas);
    const thumbnail = jpg && (await thumbnailOf(canvas, isWide));
    const { width, height } = canvas;
    canvas.width = 0;
    if (jpg) return { jpg, thumbnail, width, height, isSmaller: width < source.width };
  }
  throw new Error("Too large");
}
