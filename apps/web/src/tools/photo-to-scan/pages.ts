/** A photo of a sheet as the tool holds it, and the flat page made from it. */
import { openPicture } from "@/lib/picture";
import type { Look } from "./clean";
import { flatSize, type PaperChoice } from "./page-size";
import { scaled, turned, type Quad } from "./quad";
import { findSheet, flatten } from "./scanner";

export type Page = {
  id: number;
  file: File;
  /** A copy small enough to keep, for the screen. */
  view: ImageBitmap;
  /** Corners in shares of the photo. */
  quad: Quad;
  isSure: boolean;
  /** Quarters clockwise. */
  turn: number;
};

const VIEW_LONG = 1600;
const FIND_LONG = 500;
/** What Safari on an iPhone still draws. */
const SAFE_AREA = 16_000_000;

/** A canvas with the picture at this share of its size. */
function shrunk(picture: ImageBitmap, share: number): HTMLCanvasElement {
  const scale = Math.min(1, share, Math.sqrt(SAFE_AREA / (picture.width * picture.height)));
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(picture.width * scale)), height: Math.max(1, Math.round(picture.height * scale)) });
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.imageSmoothingQuality = "high";
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** The pixels of it, and the canvas let go. */
function read(canvas: HTMLCanvasElement) {
  const { data, width, height } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
  canvas.width = 0;
  return { data, width, height };
}

function greyOf(picture: ImageBitmap) {
  const { data, width, height } = read(shrunk(picture, FIND_LONG / Math.max(picture.width, picture.height)));
  const grey = new Uint8ClampedArray(width * height);
  for (let i = 0; i < grey.length; i++) grey[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  return { data: grey, width, height };
}

/** Null when the browser cannot draw the photo. */
export async function openPage(file: File, id: number): Promise<Page | null> {
  const picture = await openPicture(file);
  if (!picture) return null;
  const small = shrunk(picture, VIEW_LONG / Math.max(picture.width, picture.height));
  try {
    const view = await createImageBitmap(small);
    const { quad, isSure } = await findSheet(greyOf(picture));
    return { id, file, view, quad, isSure, turn: 0 };
  } finally {
    small.width = 0;
    picture.close();
  }
}

/** The flat page from a picture of the photo, at most `limit` pixels on its long side. */
export async function flatPage(picture: ImageBitmap, { quad, turn }: Page, look: Look, choice: PaperChoice, limit: number) {
  const inPicture = turned(scaled(quad, picture.width, picture.height), turn);
  const size = flatSize(inPicture, picture.width, picture.height, choice, limit);
  // No finer than the page needs, so that small print does not sparkle.
  const sides = inPicture.map((a, i) => Math.hypot(inPicture[(i + 1) % 4].x - a.x, inPicture[(i + 1) % 4].y - a.y));
  const canvas = shrunk(picture, (Math.max(size.width, size.height) * 1.25) / Math.max(...sides));
  const corners = turned(scaled(quad, canvas.width, canvas.height), turn);
  const pixels = await flatten(read(canvas), corners, size.width, size.height, look);
  return { pixels, ratio: size.ratio };
}
