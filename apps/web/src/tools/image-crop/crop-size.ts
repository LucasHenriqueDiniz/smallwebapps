/** Whole pixels, rounded down so a side worked out from the other never leaves the image. */
const wholePixels = (size: number) => Math.floor(size + 1e-6);

/** The largest area of the given proportion (width / height) that fits in the image. */
export function largestCrop(imageWidth: number, imageHeight: number, ratio: number) {
  const width = Math.min(imageWidth, wholePixels(imageHeight * ratio));
  return { width, height: heightFor(width, ratio) };
}

export const heightFor = (width: number, ratio: number) => wholePixels(Math.trunc(width) / ratio);
export const widthFor = (height: number, ratio: number) => wholePixels(Math.trunc(height) * ratio);
