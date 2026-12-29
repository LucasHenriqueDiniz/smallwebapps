/**
 * Hiding a piece of a picture for good. The piece is averaged down to a handful of
 * squares first, and only those are drawn, so there is nothing under a blur here
 * that a program could sharpen back.
 */
import type { Box, Place } from "@/components/tools/boxes/box";

export type Effect = "blur" | "pixels" | "black";
export type Cover = Box & { effect: Effect; isRound: boolean };

/** Squares along the longer side of a box: many leave a hint of the picture, few leave none. */
export const MOST_SQUARES = 16;
export const FEWEST_SQUARES = 3;
/** In pixels of the full-size photo. A small box in smaller squares would still be the picture. */
const LEAST_SIDE = 8;

export type Area = { left: number; top: number; width: number; height: number };

/** The box in whole pixels of a picture this size, grown to the next pixel on every side. */
export function areaOf({ x, y, w, h }: Place, width: number, height: number): Area {
  const [left, top] = [Math.floor(x * width), Math.floor(y * height)];
  return { left, top, width: Math.min(width, Math.ceil((x + w) * width)) - left, height: Math.min(height, Math.ceil((y + h) * height)) - top };
}

/** How many squares across and down, close to square whatever the shape of the box. `least` is the smallest side one may have. */
export function squaresFor({ width, height }: Area, along: number, least = LEAST_SIDE): [number, number] {
  const side = Math.max(Math.max(width, height) / along, least);
  return [Math.max(1, Math.round(width / side)), Math.max(1, Math.round(height / side))];
}

/** The average color of each square. Transparent pixels weigh less, so a cut-out logo keeps its color. */
export function averages({ data, width, height }: Pick<ImageData, "data" | "width" | "height">, across: number, down: number): Uint8ClampedArray<ArrayBuffer> {
  const sums = new Float64Array(across * down * 4);
  const counts = new Uint32Array(across * down);
  for (let y = 0; y < height; y++) {
    const row = Math.min(down - 1, Math.floor((y * down) / height)) * across;
    for (let x = 0; x < width; x++) {
      const square = row + Math.min(across - 1, Math.floor((x * across) / width));
      const pixel = (y * width + x) * 4;
      const alpha = data[pixel + 3];
      for (let channel = 0; channel < 3; channel++) sums[square * 4 + channel] += data[pixel + channel] * alpha;
      sums[square * 4 + 3] += alpha;
      counts[square]++;
    }
  }
  const colors = new Uint8ClampedArray(sums.length);
  counts.forEach((count, square) => {
    const alpha = sums[square * 4 + 3];
    for (let channel = 0; channel < 3; channel++) colors[square * 4 + channel] = alpha ? sums[square * 4 + channel] / alpha : 0;
    colors[square * 4 + 3] = count ? alpha / count : 0;
  });
  return colors;
}

function smallPicture(context: CanvasRenderingContext2D, area: Area, along: number, least: number): HTMLCanvasElement {
  const [across, down] = squaresFor(area, along, least);
  const small = document.createElement("canvas");
  [small.width, small.height] = [across, down];
  const pixels = context.getImageData(area.left, area.top, area.width, area.height);
  small.getContext("2d")!.putImageData(new ImageData(averages(pixels, across, down), across, down), 0, 0);
  return small;
}

/** Draws one cover on a canvas that already holds the picture. */
export function drawCover(context: CanvasRenderingContext2D, cover: Cover, along: number, least: number) {
  const area = areaOf(cover, context.canvas.width, context.canvas.height);
  const { left, top, width, height } = area;
  if (width < 1 || height < 1) return;
  const small = cover.effect === "black" ? null : smallPicture(context, area, along, least);
  context.save();
  context.beginPath();
  if (cover.isRound) context.ellipse(left + width / 2, top + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
  else context.rect(left, top, width, height);
  context.clip();
  if (small) {
    // Whatever shows through a see-through blur would be the original.
    context.clearRect(left, top, width, height);
    context.imageSmoothingEnabled = cover.effect === "blur";
    context.imageSmoothingQuality = "high";
    context.drawImage(small, left, top, width, height);
  } else {
    context.fillStyle = "#000";
    context.fillRect(left, top, width, height);
  }
  context.restore();
}

export function drawCovered(canvas: HTMLCanvasElement, picture: ImageBitmap, covers: readonly Cover[], along: number) {
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  // The copy on the screen is smaller, and has to show what the file will have.
  const least = (LEAST_SIDE * canvas.width) / picture.width;
  covers.forEach((cover) => drawCover(context, cover, along, least));
}
