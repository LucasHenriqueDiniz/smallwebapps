/** The largest area of the given proportion (width / height) that fits in the image. */
export function largestCrop(imageWidth: number, imageHeight: number, ratio: number) {
  const width = Math.min(imageWidth, Math.round(imageHeight * ratio));
  const height = Math.min(imageHeight, Math.round(width / ratio));
  return { width, height };
}
