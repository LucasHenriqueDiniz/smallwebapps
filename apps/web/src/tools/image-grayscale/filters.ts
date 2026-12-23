export type Filter = "none" | "grayscale" | "sepia" | "invert" | "contrast";

/**
 * The filters on raw RGBA pixels, with the CSS formulas the preview uses
 * (https://www.w3.org/TR/filter-effects-1/#ShorthandEquivalents). The download
 * cannot use `ctx.filter`: Safari's canvas lacks it, ignores the assignment and
 * saves the image in its original colors.
 */
const FORMULAS: Record<Filter, ((r: number, g: number, b: number) => [number, number, number]) | null> = {
  none: null,
  grayscale: (r, g, b) => {
    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return [luma, luma, luma];
  },
  sepia: (r, g, b) => [
    0.393 * r + 0.769 * g + 0.189 * b,
    0.349 * r + 0.686 * g + 0.168 * b,
    0.272 * r + 0.534 * g + 0.131 * b,
  ],
  invert: (r, g, b) => [255 - r, 255 - g, 255 - b],
  contrast: (r, g, b) => [2 * r - 127.5, 2 * g - 127.5, 2 * b - 127.5],
};

/** Rewrites the pixels in place. Transparency is left as it is. */
export function applyFilter(pixels: Uint8ClampedArray, filter: Filter): void {
  const formula = FORMULAS[filter];
  if (!formula) return;
  for (let i = 0; i < pixels.length; i += 4) {
    // The array rounds and clamps to 0-255 on its own.
    [pixels[i], pixels[i + 1], pixels[i + 2]] = formula(pixels[i], pixels[i + 1], pixels[i + 2]);
  }
}
