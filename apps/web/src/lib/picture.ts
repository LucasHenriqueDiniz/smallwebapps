/** Opening a picture to draw on, and writing it back in the format it came in. */

const JPEG_QUALITY = 0.92;
/** What Safari on an iPhone still draws. Past it, the canvas comes back empty and says nothing. */
export const SAFE_AREA = 16_777_216;

export const NOT_A_PICTURE = "This browser cannot open this picture. If it is a HEIC from an iPhone, turn it into a JPG with the HEIC to JPG tool first.";

/** Null when the browser cannot draw it. The photo comes turned the way it is meant to be seen. */
export async function openPicture(file: File): Promise<ImageBitmap | null> {
  try {
    return await createImageBitmap(file);
  } catch {
    return null;
  }
}

type Size = { width: number; height: number };

/** The same shape in `area` pixels or fewer. Rounded down: one pixel over and an iPhone draws nothing. */
export function sizeWithin({ width, height }: Size, area: number): Size {
  const scale = Math.min(1, Math.sqrt(area / (width * height)));
  return { width: Math.max(1, Math.floor(width * scale)), height: Math.max(1, Math.floor(height * scale)) };
}

/** A canvas of the picture's shape, no larger than `area` pixels. */
export function canvasFor(picture: Size, area = Infinity): HTMLCanvasElement {
  return Object.assign(document.createElement("canvas"), sizeWithin(picture, area));
}

/** A GIF can be see-through and a JPEG cannot, so it comes out as a PNG. */
const writes = (type: string) => ({ "image/png": "image/png", "image/webp": "image/webp", "image/gif": "image/png" })[type] ?? "image/jpeg";
const extensions: Record<string, string> = { "image/png": "png", "image/webp": "webp", "image/jpeg": "jpg" };
const toBlob = (canvas: HTMLCanvasElement, type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, JPEG_QUALITY));

/** A canvas this browser gave up on takes no drawing, and does not complain. A dot in its last corner tells. */
export function takesDrawing(canvas: HTMLCanvasElement): boolean {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return false;
  const [x, y] = [canvas.width - 1, canvas.height - 1];
  context.fillRect(x, y, 1, 1);
  const isDrawn = context.getImageData(x, y, 1, 1).data[3] === 255;
  context.clearRect(x, y, 1, 1);
  return isDrawn;
}

export type Written = { file: File; width: number; height: number; isSmaller: boolean };

/**
 * Draws at full size and writes the file. If the browser cannot hold a picture that
 * large, it writes the largest one it can and says so.
 */
export async function writePicture(source: File, picture: ImageBitmap, draw: (canvas: HTMLCanvasElement) => void): Promise<Written> {
  const type = writes(source.type);
  const stem = source.name.replace(/\.[^.]+$/, "") || "photo";
  for (const area of [Infinity, SAFE_AREA]) {
    const canvas = canvasFor(picture, area);
    if (!takesDrawing(canvas)) continue;
    draw(canvas);
    const blob = await toBlob(canvas, type);
    const { width, height } = canvas;
    canvas.width = 0;
    // Safari writes a PNG when asked for a WebP, so the name follows what came out.
    if (blob) return { file: new File([blob], `${stem}-covered.${extensions[blob.type] ?? "png"}`, { type: blob.type }), width, height, isSmaller: width < picture.width };
  }
  throw new Error("This picture is too large for this browser.");
}
