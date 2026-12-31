/** Drawing the crop and the sheet on canvases, and writing them as JPEG. */
import type { Frame } from "./geometry";
import { withDensity, withinSize } from "./jpeg";
import type { Output } from "./output";
import type { Sheet } from "./sheet";

const PRINT_QUALITY = 0.95;

export function drawCrop(canvas: HTMLCanvasElement, picture: ImageBitmap, frame: Frame) {
  const context = canvas.getContext("2d")!;
  context.save();
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = "high";
  context.translate(canvas.width / 2, canvas.height / 2);
  context.scale(canvas.height / frame.height, canvas.height / frame.height);
  context.rotate(frame.angle);
  context.drawImage(picture, -frame.cx, -frame.cy);
  context.restore();
}

/** `dots` is how many pixels of the canvas one millimetre of paper gets. */
export function drawSheet(canvas: HTMLCanvasElement, photo: HTMLCanvasElement, sheet: Sheet, dots: number) {
  [canvas.width, canvas.height] = [Math.round(sheet.width * dots), Math.round(sheet.height * dots)];
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = "high";
  for (const { x, y, width, height } of sheet.photos) {
    context.drawImage(photo, Math.round(x * dots), Math.round(y * dots), Math.round(width * dots), Math.round(height * dots));
  }
  context.strokeStyle = "#555";
  context.lineWidth = Math.max(1, dots * 0.15);
  context.beginPath();
  for (const { x1, y1, x2, y2 } of sheet.marks) {
    context.moveTo(x1 * dots, y1 * dots);
    context.lineTo(x2 * dots, y2 * dots);
  }
  context.stroke();
}

const bytesOf = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Uint8Array>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? void blob.arrayBuffer().then((data) => resolve(new Uint8Array(data))) : reject(new Error("No JPEG"))), "image/jpeg", quality),
  );

export async function printJpeg(canvas: HTMLCanvasElement, dpi: number): Promise<Uint8Array> {
  return withDensity(await bytesOf(canvas, PRINT_QUALITY), dpi);
}

/** The single photo. Null when no quality brings it under the size asked. */
export async function photoJpeg(picture: ImageBitmap, frame: Frame, { width, height, dpi, kilobytes }: Output): Promise<Uint8Array | null> {
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  drawCrop(canvas, picture, frame);
  try {
    if (dpi) return await printJpeg(canvas, dpi);
    const [min, max] = kilobytes ?? [0, Infinity];
    return await withinSize((quality) => bytesOf(canvas, quality), max * 1000, min * 1000);
  } finally {
    canvas.width = 0;
  }
}
